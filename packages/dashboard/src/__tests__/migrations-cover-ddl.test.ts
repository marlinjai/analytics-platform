/**
 * Deployments build their Postgres schema only from packages/shared/src/migrations.
 * postgres-ddl.ts declares the same tables for reference; a table declared there
 * but created by no migration does not exist in production (test_links did not,
 * so every test-link request failed). This pins that every declared table has a
 * migration that creates it.
 */
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import * as ddl from '../../../shared/src/postgres-ddl';

const MIGRATIONS = join(__dirname, '../../../shared/src/migrations');
const created = (sql: string) =>
  [...sql.matchAll(/CREATE TABLE IF NOT EXISTS (\w+)/gi)].map((m) => m[1]!.toLowerCase());

describe('Postgres migrations', () => {
  it('create every table declared in postgres-ddl.ts', () => {
    const declared = (Object.values(ddl) as unknown[])
      .filter((v): v is string => typeof v === 'string')
      .flatMap((sql) => created(sql));
    expect(declared.length).toBeGreaterThan(0);
    const migrated = new Set(
      readdirSync(MIGRATIONS)
        .filter((f) => f.endsWith('-postgres.sql'))
        .flatMap((f) => created(readFileSync(join(MIGRATIONS, f), 'utf-8'))),
    );
    expect(declared.filter((t) => !migrated.has(t))).toEqual([]);
  });
});
