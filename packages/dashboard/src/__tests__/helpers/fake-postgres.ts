/**
 * An in-memory stand-in for the postgres.js tagged template, for tests that
 * call route handlers in-process. It runs the small SQL dialect the API routes
 * use (SELECT, INSERT ... RETURNING, ON CONFLICT, UPDATE, DELETE, with
 * `col = value` / `IS [NOT] NULL` conditions joined by AND) against tables whose
 * columns and defaults mirror the DDL in packages/shared/src/migrations. So a
 * route answers exactly the columns its SQL selects, and a strict response
 * schema fails when the SQL and the documented shape disagree.
 *
 * Like Postgres, a non-UUID compared with a uuid column is an error, not a miss.
 * SQL it does not understand throws, so a new query shape fails loudly.
 */
import { randomUUID } from 'node:crypto';

type Row = Record<string, unknown>;

const UUID_COLUMNS = new Set(['id', 'project_id', 'experiment_id', 'company_id']);
const UUID_TEXT = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

let clock = Date.parse('2026-12-15T09:00:00.000Z');
const now = () => new Date((clock += 1000));

/** Column defaults per table, from the DDL. `id` is added for every table that has one. */
const DEFAULTS: Record<string, () => Row> = {
  projects: () => ({ allowed_origins: [], created_at: now(), updated_at: now() }),
  api_keys: () => ({ created_at: now(), last_used_at: null, revoked_at: null }),
  project_settings: () => ({ updated_at: now() }),
  experiments: () => ({
    description: '',
    hypothesis: '',
    status: 'draft',
    targeting: {},
    min_sessions_per_variant: 100,
    winner_variant: null,
    created_at: now(),
    started_at: null,
    ended_at: null,
  }),
  experiment_goals: () => ({ is_primary: false, created_at: now() }),
  feature_flags: () => ({
    description: '',
    enabled: false,
    rollout_percentage: 100,
    variants: null,
    targeting: {},
    created_at: now(),
    updated_at: now(),
  }),
  funnels: () => ({ created_at: now() }),
  test_links: () => ({ language: 'de', auto_consent: true, active: true, created_at: now() }),
};

const JSON_VALUE = Symbol('json');
/** Splits on the commas outside parentheses and quoted strings, at any nesting depth. */
const splitTop = (text: string) => {
  const parts: string[] = [];
  let depth = 0;
  let start = 0;
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    if (text[i] === "'") quoted = !quoted;
    else if (quoted) continue;
    else if (text[i] === '(') depth++;
    else if (text[i] === ')') depth--;
    else if (text[i] === ',' && depth === 0) {
      parts.push(text.slice(start, i));
      start = i + 1;
    }
  }
  parts.push(text.slice(start));
  return parts.map((s) => s.trim());
};

export function createFakePostgres() {
  const tables: Record<string, Row[]> = Object.fromEntries(Object.keys(DEFAULTS).map((t) => [t, []]));
  let failures = 0;

  function run(sql: string, values: unknown[]): Row[] {
    const value = (token: string, row?: Row, excluded?: Row): unknown => {
      const t = token.trim();
      if (/^\$\d+$/.test(t)) {
        const v = values[Number(t.slice(1)) - 1];
        return v && typeof v === 'object' && JSON_VALUE in v ? (v as { [JSON_VALUE]: unknown })[JSON_VALUE] : v;
      }
      if (t === 'now()') return now();
      if (t === 'true' || t === 'false') return t === 'true';
      if (t === 'NULL' || t === 'null') return null;
      if (/^'.*'$/.test(t)) return t.slice(1, -1);
      const coalesce = /^COALESCE\((.+), (\w+)\)$/.exec(t);
      if (coalesce) return value(coalesce[1]!) ?? row?.[coalesce[2]!];
      const keep = /^COALESCE\((\w+), (.+)\)$/.exec(t);
      if (keep) return row?.[keep[1]!] ?? value(keep[2]!, row, excluded);
      if (t.startsWith('EXCLUDED.')) return excluded?.[t.slice(9)];
      throw new Error(`fake postgres: unsupported value ${t} in: ${sql}`);
    };
    const matches = (row: Row, where?: string) =>
      !where ||
      where.split(' AND ').every((cond) => {
        const isNull = /^(\w+) IS (NOT )?NULL$/.exec(cond);
        if (isNull) return (row[isNull[1]!] == null) !== Boolean(isNull[2]);
        const inList = /^(\w+) IN \((.+)\)$/.exec(cond);
        if (inList) return splitTop(inList[2]!).some((v) => row[inList[1]!] === value(v));
        const eq = /^(\w+) = (.+)$/.exec(cond);
        if (!eq) throw new Error(`fake postgres: unsupported condition ${cond}`);
        const expected = value(eq[2]!);
        if (UUID_COLUMNS.has(eq[1]!) && typeof expected === 'string' && !UUID_TEXT.test(expected)) {
          throw Object.assign(new Error(`invalid input syntax for type uuid: "${expected}"`), { code: '22P02' });
        }
        return row[eq[1]!] === expected;
      });
    const project = (row: Row, columns?: string): Row => {
      if (!columns || columns === '*') return structuredClone(row);
      if (columns === '1') return { '?column?': 1 };
      return Object.fromEntries(splitTop(columns).map((c) => [c, structuredClone(row[c])]));
    };
    const assign = (row: Row, set: string, excluded?: Row) => {
      const updates = splitTop(set).map((part) => {
        const [column, expr] = part.split(/ = (.*)/s);
        return [column!, value(expr!, row, excluded)] as const;
      });
      for (const [column, v] of updates) row[column] = v;
    };

    if (sql === 'SELECT 1') return [{ '?column?': 1 }];
    let m = /^SELECT (.+?) FROM (\w+)(?: WHERE (.+?))?(?: ORDER BY (.+?))?(?: LIMIT (\d+))?$/.exec(sql);
    if (m) {
      const [, columns, table, where, orderBy, limit] = m;
      const rows = tables[table!]!.filter((r) => matches(r, where));
      for (const key of (orderBy ?? '').split(', ').filter(Boolean).reverse()) {
        const [column, dir] = key.split(' ');
        const sign = dir === 'DESC' ? -1 : 1;
        rows.sort((a, b) => {
          const x = a[column!] as number | Date | boolean;
          const y = b[column!] as number | Date | boolean;
          return x === y ? 0 : (x > y ? 1 : -1) * sign;
        });
      }
      return rows.slice(0, limit ? Number(limit) : undefined).map((r) => project(r, columns));
    }
    m = /^INSERT INTO (\w+) \(([^)]+)\) VALUES \((.+?)\)(?: ON CONFLICT \(([^)]+)\) DO UPDATE SET (.+?))?(?: RETURNING (.+))?$/.exec(
      sql,
    );
    if (m) {
      const [, table, columns, exprs, conflict, set, returning] = m;
      const row: Row = { ...(table === 'project_settings' ? {} : { id: randomUUID() }), ...DEFAULTS[table!]!() };
      const given = splitTop(exprs!);
      splitTop(columns!).forEach((c, i) => (row[c] = value(given[i]!)));
      const existing = conflict
        ? tables[table!]!.find((r) => splitTop(conflict).every((c) => r[c] === row[c]))
        : undefined;
      if (existing) assign(existing, set!, row);
      else tables[table!]!.push(row);
      return returning ? [project(existing ?? row, returning)] : [];
    }
    m = /^UPDATE (\w+) SET (.+?) WHERE (.+?)(?: RETURNING (.+))?$/.exec(sql);
    if (m) {
      const [, table, set, where, returning] = m;
      const rows = tables[table!]!.filter((r) => matches(r, where));
      rows.forEach((r) => assign(r, set!));
      return returning ? rows.map((r) => project(r, returning)) : [];
    }
    m = /^DELETE FROM (\w+) WHERE (.+?)(?: RETURNING (.+))?$/.exec(sql);
    if (m) {
      const [, table, where, returning] = m;
      const gone = tables[table!]!.filter((r) => matches(r, where));
      tables[table!] = tables[table!]!.filter((r) => !gone.includes(r));
      return returning ? gone.map((r) => project(r, returning)) : [];
    }
    throw new Error(`fake postgres: unsupported SQL: ${sql}`);
  }

  async function sql(strings: TemplateStringsArray, ...values: unknown[]): Promise<Row[]> {
    if (failures > 0) {
      failures -= 1;
      throw new Error('connection refused');
    }
    const text = strings
      .map((s, i) => (i === 0 ? s : `$${i}${s}`))
      .join('')
      .replace(/\s+/g, ' ')
      .trim();
    return run(text, values);
  }

  return Object.assign(sql, {
    json: (v: unknown) => ({ [JSON_VALUE]: v }),
    tables,
    /** The next `count` queries fail as if the database were down. */
    failNext(count = 1) {
      failures = count;
    },
  });
}
