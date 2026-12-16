/**
 * The documented contract against the real route handlers: every operation in
 * src/openapi/registry.ts is called in-process, and every answer is checked
 * against the registry: the status must be documented and a JSON body must
 * strict-parse with the documented schema. A field added, removed or retyped in
 * a route fails here until the registry, and with it docs/public/openapi.json,
 * says the same.
 *
 * Postgres is an in-memory fake that runs the routes' own SQL against
 * DDL-shaped tables (helpers/fake-postgres.ts). auth-brain, ClickHouse, the
 * rate limiter and the daily salt are stubbed; key validation, the company
 * boundary and the role ladder run for real.
 */
import { randomBytes } from 'node:crypto';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';
import { operations, type ApiOperation, type Role } from '@/openapi/registry';
import { PUBLIC_BASE_URL } from '@/openapi/build-spec';
import { createFakePostgres } from './helpers/fake-postgres';

const fakeCredential = (prefix: string) => `${prefix}_${randomBytes(16).toString('hex')}`;

const { db, serviceAccounts, clickhouse, chRows } = vi.hoisted(() => ({
  db: { current: null as unknown },
  serviceAccounts: new Map<string, unknown>(),
  chRows: { next: [] as unknown[][] },
  clickhouse: { command: async () => undefined } as Record<string, unknown>,
}));

vi.mock('next/headers', () => ({ cookies: async () => ({ get: () => undefined }) }));
vi.mock('@/lib/auth-brain', () => ({
  authBrainClient: {
    verifySession: async () => null,
    verifyApiKey: async (key: string) => serviceAccounts.get(key) ?? null,
  },
}));
vi.mock('@/lib/db', () => ({ getDb: () => db.current }));
vi.mock('@/lib/clickhouse', async (original) => ({
  ...(await original<typeof import('@/lib/clickhouse')>()),
  getClickHouse: () => clickhouse,
  insertEvents: vi.fn(async () => undefined),
}));
vi.mock('@/lib/rate-limit', () => ({ checkRateLimit: vi.fn(() => true) }));
vi.mock('@/lib/daily-salt', () => ({ getCurrentSalt: async () => 'test-salt' }));

import { insertEvents } from '@/lib/clickhouse';
import { checkRateLimit } from '@/lib/rate-limit';

const fake = createFakePostgres();
db.current = fake;
// Each ClickHouse query answers the next prepared row set (empty when none).
clickhouse.query = vi.fn(async () => ({ json: async () => chRows.next.shift() ?? [{ 1: 1 }] }));

const COMPANY = '7a1e9c04-2b3d-4f5e-8a6b-0c9d8e7f6a51';
const OTHER_COMPANY = '9c2b7d10-4e6f-4a8b-b1c3-d5e7f9a1b2c4';
const UNKNOWN_ID = '00000000-0000-4000-8000-000000000000';

function serviceAccount(role: string, company = COMPANY, grants = ['analytics']) {
  const key = fakeCredential('sk_live');
  serviceAccounts.set(key, {
    principal: { id: `sa-${role}`, scope: { type: 'tenant', id: company, app_grants: grants } },
    key: { id: `key-${role}` },
    effective_roles: { tenant_groups: [], tenants: [{ id: company, role, source: 'direct' }], workspaces: [] },
  });
  return key;
}
const KEYS: Record<Role, string> = {
  viewer: serviceAccount('viewer'),
  member: serviceAccount('member'),
  admin: serviceAccount('admin'),
};
const NO_GRANT = serviceAccount('admin', COMPANY, []);
const OTHER = serviceAccount('admin', OTHER_COMPANY);
const ADMIN = KEYS.admin;

const API_DIR = fileURLToPath(new URL('../app/api', import.meta.url));
type Handler = (req: NextRequest, ctx: { params: Promise<Record<string, string>> }) => Promise<Response>;

const checked = new Set<string>();
const op = (id: string): ApiOperation => {
  const found = operations.find((o) => o.operationId === id);
  if (!found) throw new Error(`unknown operation ${id}`);
  return found;
};

interface CallOptions {
  key?: string;
  params?: Record<string, string>;
  query?: string;
  body?: unknown;
  rawBody?: string;
  headers?: Record<string, string>;
  /** A pattern the `error` message must match. */
  error?: RegExp;
}

/** Calls one documented operation and checks the answer against the registry. */
async function call(operationId: string, expected: number, opts: CallOptions = {}) {
  const o = op(operationId);
  const params = opts.params ?? {};
  const path = o.path.replace(/\{(\w+)\}/g, (_, name: string) => {
    if (params[name] === undefined) throw new Error(`no value for path parameter ${name}`);
    return params[name]!;
  });
  const dir = o.path.replace(/^\/api\//, '').replace(/\{(\w+)\}/g, '[$1]');
  const mod = (await import(join(API_DIR, dir, 'route.ts'))) as Record<string, Handler>;
  const headers: Record<string, string> = { 'x-forwarded-for': '127.0.0.1', ...opts.headers };
  if (opts.key) headers['x-api-key'] = opts.key;
  const hasBody = opts.body !== undefined || opts.rawBody !== undefined;
  if (hasBody) headers['content-type'] = 'application/json';
  const req = new NextRequest(`${PUBLIC_BASE_URL}${path}${opts.query ? `?${opts.query}` : ''}`, {
    method: o.method.toUpperCase(),
    headers,
    ...(hasBody ? { body: opts.rawBody ?? JSON.stringify(opts.body) } : {}),
  });
  const res = await mod[o.method.toUpperCase()]!(req, { params: Promise.resolve(params) });
  const text = await res.text();
  expect(res.status, `${operationId}: ${text.slice(0, 300)}`).toBe(expected);
  const documented = o.responses[expected];
  if (!documented) throw new Error(`${operationId} answers ${expected}, which is not documented`);
  if (documented.schema) {
    const parsed = documented.schema.safeParse(JSON.parse(text));
    expect(parsed.success, `${operationId} ${expected}: ${parsed.error?.message}`).toBe(true);
  } else {
    expect(text, `${operationId} ${expected} documents no body`).toBe('');
  }
  if (opts.error) expect((JSON.parse(text) as { error: string }).error).toMatch(opts.error);
  checked.add(`${operationId} ${expected}`);
  return JSON.parse(text || 'null');
}

async function newProject(name = 'Example Shop', domain = 'shop.example.com') {
  const { project } = await call('createProject', 201, { key: ADMIN, body: { name, domain, companyId: COMPANY } });
  return project.id as string;
}

async function newProjectKey(projectId: string) {
  const { key } = await call('createKey', 201, {
    key: ADMIN,
    params: { projectId },
    body: { label: 'Website', environment: 'live' },
  });
  return key.fullKey as string;
}

const pageview = (projectId: string) => ({
  type: 'pageview',
  projectId,
  sessionId: 's-1',
  timestamp: Date.now(),
  url: 'https://shop.example.com/pricing',
});

describe('documented responses match the running API', () => {
  it('health', async () => {
    await call('health', 200);
    fake.failNext();
    await call('health', 503, { query: 'strict=true' });
  });

  it('projects, settings and config', async () => {
    const projectId = await newProject();
    const params = { projectId };
    await call('createProject', 400, { key: ADMIN, body: { name: 'x' }, error: /Validation failed/ });
    await call('createProject', 400, { key: ADMIN, rawBody: '{"name":', error: /Invalid JSON/ });
    await call('createProject', 403, {
      key: OTHER,
      body: { name: 'x', domain: 'x.example.com', companyId: COMPANY },
      error: /admin access/,
    });
    const listed = await call('listProjects', 200, { key: KEYS.viewer, query: 'domain=shop.example.com' });
    expect(listed.projects.map((p: { id: string }) => p.id)).toContain(projectId);
    expect((await call('listProjects', 200, { key: OTHER })).projects).toEqual([]);

    await call('getProject', 200, { key: KEYS.viewer, params });
    await call('getProject', 404, { key: ADMIN, params: { projectId: 'not-a-uuid' } });
    for (const method of ['updateProject', 'replaceProject']) {
      await call(method, 200, { key: ADMIN, params, body: { name: 'Example Shop (EU)' } });
      await call(method, 400, { key: ADMIN, params, body: { allowedOrigins: ['not a host'] } });
      await call(method, 400, { key: ADMIN, params, rawBody: 'nope' });
    }

    await call('updateSettings', 200, { key: ADMIN, params, body: { replay: true, recordCanvas: 'off' } });
    await call('updateSettings', 400, { key: ADMIN, params, body: [1], error: /JSON object/ });
    const { settings } = await call('getSettings', 200, { key: KEYS.viewer, params });
    expect(settings).toEqual({ replay: true, recordCanvas: 'off' });

    const config = await call('getProjectConfig', 200, { params });
    expect(config.config).toMatchObject({ replay: true, heatmap: true, recordCanvas: 'off' });
    await call('getProjectConfig', 404, { params: { projectId: UNKNOWN_ID } });
    await call('getProjectConfig', 404, { params: { projectId: 'not-a-uuid' } });

    const command = vi.fn(async () => undefined);
    clickhouse.command = command;
    await call('resetProjectData', 200, { key: ADMIN, params });
    // The project id travels as a query parameter, never inside the SQL text.
    expect(command).toHaveBeenCalledTimes(2);
    for (const [arg] of command.mock.calls as unknown as [{ query: string; query_params: unknown }][]) {
      expect(arg.query).not.toContain(projectId);
      expect(arg.query).toContain('{projectId: UUID}');
      expect(arg.query_params).toEqual({ projectId });
    }
    await call('deleteProject', 200, { key: ADMIN, params });
    await call('getProject', 404, { key: ADMIN, params });
  });

  it('keys and ingestion', async () => {
    const projectId = await newProject('Example Shop Events');
    const params = { projectId };
    const projectKey = await newProjectKey(projectId);
    await call('createKey', 400, { key: ADMIN, params, body: { label: 'x', environment: 'prod' } });
    const { keys } = await call('listKeys', 200, { key: KEYS.viewer, params });
    expect(keys[0].last_used_at).toBeNull();

    await call('collectEvents', 200, { key: projectKey, body: [pageview(projectId)] });
    await call('collectEvents', 200, { query: `key=${projectKey}`, body: [pageview(projectId)] });
    await call('collectEvents', 400, { key: projectKey, rawBody: '[{', error: /Invalid JSON/ });
    await call('collectEvents', 400, { key: projectKey, body: [], error: /Validation failed/ });
    await call('collectEvents', 401, { body: [pageview(projectId)] });
    await call('collectEvents', 401, { key: fakeCredential('ap_live'), body: [pageview(projectId)] });
    await call('collectEvents', 403, { key: ADMIN, body: [pageview(projectId)], error: /project key/ });
    await call('collectEvents', 403, { key: projectKey, body: [pageview(UNKNOWN_ID)], error: /does not match/ });
    vi.mocked(checkRateLimit).mockReturnValueOnce(false);
    await call('collectEvents', 429, { key: projectKey, body: [pageview(projectId)] });
    vi.mocked(insertEvents).mockRejectedValueOnce(new Error('down'));
    await call('collectEvents', 500, { key: projectKey, body: [pageview(projectId)] });
    await call('updateProject', 200, { key: ADMIN, params, body: { allowedOrigins: ['shop.example.com'] } });
    await call('collectEvents', 204, {
      key: projectKey,
      body: [pageview(projectId)],
      headers: { origin: 'https://staging.example.com' },
    });

    const serverEvent = [{ eventName: 'order_completed', unitId: 'customer-1042' }];
    await call('ingestEvents', 200, { key: projectKey, body: serverEvent });
    await call('ingestEvents', 400, { key: projectKey, body: [{ unitId: 'x' }], error: /Validation failed/ });
    await call('ingestEvents', 401, { body: serverEvent });
    await call('ingestEvents', 403, { key: ADMIN, body: serverEvent, error: /project key/ });
    vi.mocked(checkRateLimit).mockReturnValueOnce(false);
    await call('ingestEvents', 429, { key: projectKey, body: serverEvent });
    vi.mocked(insertEvents).mockRejectedValueOnce(new Error('down'));
    await call('ingestEvents', 500, { key: projectKey, body: serverEvent });

    const keyId = fake.tables.api_keys!.find((k) => k.project_id === projectId)!.id as string;
    await call('revokeKey', 200, { key: ADMIN, params: { projectId, keyId } });
    await call('revokeKey', 404, { key: ADMIN, params: { projectId, keyId } });
    await call('revokeKey', 404, { key: ADMIN, params: { projectId, keyId: 'not-a-uuid' } });
    await call('ingestEvents', 401, { key: projectKey, body: serverEvent });
  });

  it('experiments and goals', async () => {
    const projectId = await newProject('Example Shop Experiments');
    const key = KEYS.member;
    const body = op('createExperiment').bodyExample;
    const { experiment } = await call('createExperiment', 201, { key, params: { projectId }, body });
    const params = { projectId, experimentId: experiment.id as string };
    await call('createExperiment', 409, { key, params, body });
    await call('createExperiment', 400, { key, params, body: { key: 'Bad Key', name: 'x', variants: [] } });
    await call('listExperiments', 200, { key: KEYS.viewer, params, query: 'status=draft' });
    await call('listExperiments', 400, { key, params, query: 'status=finished', error: /status/ });
    await call('getExperiment', 200, { key, params });
    await call('getExperiment', 404, { key, params: { ...params, experimentId: UNKNOWN_ID } });
    await call('getExperiment', 404, { key, params: { ...params, experimentId: 'not-a-uuid' } });
    await call('updateExperiment', 200, { key, params, body: { hypothesis: 'Green converts better.' } });

    await call('startExperiment', 400, { key, params, error: /goal/ });
    await call('getExperimentResults', 400, { key, params, error: /no goals/ });
    await call('createGoal', 400, { key, params, body: { name: 'x', goal_type: 'scroll', target: 'x' } });
    await call('createGoal', 201, { key, params, body: op('createGoal').bodyExample });
    await call('listGoals', 200, { key, params });
    await call('startExperiment', 200, { key, params });
    await call('startExperiment', 400, { key, params, error: /Cannot start/ });
    const startedAt = () => fake.tables.experiments!.find((e) => e.id === params.experimentId)!.started_at;
    const started = startedAt();
    expect(started).toBeInstanceOf(Date);
    await call('pauseExperiment', 403, { key: KEYS.viewer, params });
    await call('pauseExperiment', 200, { key, params });
    expect((await call('getProjectConfig', 200, { params: { projectId } })).experiments).toHaveLength(0);
    await call('pauseExperiment', 400, { key, params, error: /Cannot pause/ });
    await call('pauseExperiment', 404, { key, params: { ...params, experimentId: UNKNOWN_ID } });
    await call('pauseExperiment', 404, { key, params: { ...params, experimentId: 'not-a-uuid' } });
    await call('startExperiment', 200, { key, params });
    expect(startedAt()).toEqual(started);
    expect((await call('getProjectConfig', 200, { params: { projectId } })).experiments).toHaveLength(1);
    await call('updateExperiment', 400, { key, params, body: { targeting: { percentage: 50 } }, error: /draft/ });

    chRows.next = [
      [
        { variant: 'control', unique_sessions: '120' },
        { variant: 'green', unique_sessions: '118' },
      ],
      [
        { variant: 'control', converted_sessions: '12' },
        { variant: 'green', converted_sessions: '19' },
      ],
    ];
    const { results } = await call('getExperimentResults', 200, { key: KEYS.viewer, params });
    expect(results.variants.map((v: { sessions: number }) => v.sessions)).toEqual([120, 118]);
    // The first call after a start: no events yet, so no division may yield NaN (serialized as null).
    chRows.next = [[], []];
    const empty = await call('getExperimentResults', 200, { key, params });
    expect(empty.results.status).toBe('needs_data');

    await call('stopExperiment', 400, { key, params, body: { winnerVariant: 'blue' }, error: /winnerVariant/ });
    await call('stopExperiment', 400, { key, params, body: { winnerVariant: 7 }, error: /Validation failed/ });
    await call('stopExperiment', 400, { key, params, rawBody: '{', error: /Invalid JSON/ });
    // A misspelled field is refused, not dropped (which would stop without a winner).
    await call('stopExperiment', 400, { key, params, body: { winner: 'green' }, error: /Validation failed/ });
    const stopped = await call('stopExperiment', 200, { key, params, body: { winnerVariant: 'green' } });
    expect(stopped.experiment).toMatchObject({ status: 'completed', winner_variant: 'green' });
    await call('stopExperiment', 400, { key, params, error: /Cannot stop/ });

    await call('deleteExperiment', 200, { key, params });
    await call('deleteExperiment', 404, { key, params });
    await call('listGoals', 404, { key, params });
    await call('createGoal', 404, { key, params, body: op('createGoal').bodyExample });
    await call('getExperimentResults', 404, { key, params });
  });

  it('flags', async () => {
    const projectId = await newProject('Example Shop Flags');
    const key = KEYS.member;
    const body = op('createFlag').bodyExample;
    const { flag } = await call('createFlag', 201, { key, params: { projectId }, body });
    const params = { projectId, flagId: flag.id as string };
    await call('createFlag', 409, { key, params, body });
    await call('createFlag', 400, { key, params, body: { key: 'x', name: 'x', rollout_percentage: 101 } });
    await call('listFlags', 200, { key: KEYS.viewer, params });
    expect((await call('getProjectConfig', 200, { params })).flags).toHaveLength(1);
    await call('getFlag', 200, { key, params });
    await call('getFlag', 404, { key, params: { ...params, flagId: 'not-a-uuid' } });
    await call('updateFlag', 200, {
      key,
      params,
      body: { variants: [{ key: 'a', weight: 50 }, { key: 'b', weight: 50 }] },
    });
    await call('updateFlag', 400, { key, params, body: { enabled: 'yes' } });
    await call('updateFlag', 404, { key, params: { ...params, flagId: UNKNOWN_ID }, body: { enabled: true } });
    await call('deleteFlag', 200, { key, params });
    await call('deleteFlag', 404, { key, params });
  });

  it('funnels', async () => {
    const projectId = await newProject('Example Shop Funnels');
    const key = KEYS.member;
    const { funnel } = await call('createFunnel', 201, {
      key,
      params: { projectId },
      body: op('createFunnel').bodyExample,
    });
    const params = { projectId, funnelId: funnel.id as string };
    await call('createFunnel', 400, { key, params, body: { name: 'x', steps: [] } });
    await call('listFunnels', 200, { key: KEYS.viewer, params });
    chRows.next = [[{ step_0: '40', step_1: '12' }]];
    const got = await call('getFunnel', 200, { key, params, query: 'from=2026-12-01T00:00:00Z' });
    expect(got.results.map((r: { sessions: number }) => r.sessions)).toEqual([40, 12]);
    await call('getFunnel', 400, { key, params, query: 'from=last-week', error: /Validation failed/ });
    // Dates and zone-less timestamps are accepted (normalised to UTC).
    await call('getFunnel', 200, { key, params, query: 'from=2026-12-01&to=2026-12-02T12:00:00' });
    await call('getFunnel', 404, { key, params: { ...params, funnelId: UNKNOWN_ID } });
    await call('deleteFunnel', 200, { key, params });
    await call('deleteFunnel', 404, { key, params });
  });

  it('test links', async () => {
    const projectId = await newProject('Example Shop QA');
    const key = KEYS.member;
    const params = { projectId };
    const { link } = await call('createTestLink', 201, { key, params, body: op('createTestLink').bodyExample });
    await call('createTestLink', 400, { key, params, body: { label: 'x', variant: 7, targetUrl: 'x' } });
    await call('createTestLink', 400, { key, params, rawBody: 'null' });
    await call('listTestLinks', 200, { key: KEYS.viewer, params });
    await call('deleteTestLink', 400, { key, params, error: /id/ });
    await call('deleteTestLink', 200, { key, params, query: `id=${link.id}` });
    await call('deleteTestLink', 404, { key, params, query: `id=${link.id}` });
    await call('deleteTestLink', 404, { key, params, query: 'id=not-a-uuid' });
  });

  it('refuses keys that may not perform an operation, on every management operation', async () => {
    const projectId = await newProject('Example Shop Doors');
    const projectKey = await newProjectKey(projectId);
    const params = {
      projectId,
      experimentId: UNKNOWN_ID,
      flagId: UNKNOWN_ID,
      funnelId: UNKNOWN_ID,
      keyId: UNKNOWN_ID,
    };
    const below: Partial<Record<Role, Role>> = { member: 'viewer', admin: 'member' };
    for (const o of operations.filter((x) => x.auth === 'serviceAccountKey')) {
      const body = o.body ? o.bodyExample : undefined;
      const scoped = o.path.includes('{projectId}');
      await call(o.operationId, 401, { params, body, error: /Unauthorized/ });
      await call(o.operationId, 401, { key: fakeCredential('sk_live'), params, body, error: /Invalid or revoked/ });
      await call(o.operationId, 403, {
        key: projectKey,
        params,
        body,
        error: scoped ? /only send events/ : /Project-level API keys/,
      });
      await call(o.operationId, 403, { key: NO_GRANT, params, body, error: /access to Analytics/ });
      if (scoped) await call(o.operationId, 404, { key: OTHER, params, body, error: /Not found/ });
      const lower = o.role && below[o.role];
      if (lower) {
        await call(o.operationId, 403, { key: KEYS[lower], params, body, error: /Forbidden|admin access/ });
      }
    }
  });

  it('answers 404 for a malformed sub-resource id, on every operation that has one', async () => {
    const projectId = await newProject('Example Shop Ids');
    const subIds = ['experimentId', 'flagId', 'funnelId', 'keyId'];
    for (const o of operations.filter((x) => subIds.some((id) => x.path.includes(`{${id}}`)))) {
      const params = Object.fromEntries([['projectId', projectId], ...subIds.map((id) => [id, 'not-a-uuid'])]);
      await call(o.operationId, 404, { key: ADMIN, params, body: o.body ? o.bodyExample : undefined });
    }
  });

  it('refuses a body that is not JSON, on every operation that takes one', async () => {
    const projectId = await newProject('Example Shop Bodies');
    const params = { projectId, experimentId: UNKNOWN_ID, flagId: UNKNOWN_ID };
    for (const o of operations.filter((x) => x.body && x.auth === 'serviceAccountKey' && !x.bodyOptional)) {
      await call(o.operationId, 400, { key: ADMIN, params, rawBody: '{"name":', error: /Invalid JSON/ });
    }
  });

  // A status that needs a crashed server or a real network fault.
  const NOT_EXERCISED = new Set<number>();

  // Runs last (tests in a file run in order) and reads what the tests above
  // recorded; run the whole file, not a filtered subset.
  it('exercises every documented response', () => {
    const missing = operations.flatMap((o) =>
      Object.keys(o.responses)
        .map(Number)
        .filter((status) => !NOT_EXERCISED.has(status) && !checked.has(`${o.operationId} ${status}`))
        .map((status) => `${o.operationId} ${status}`),
    );
    expect(missing, 'documented responses no test exercised').toEqual([]);
  });
});
