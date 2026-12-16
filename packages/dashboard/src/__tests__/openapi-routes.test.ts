/**
 * Keeps the OpenAPI registry honest against the file system: every exported
 * method of every app/api route.ts must be documented in
 * src/openapi/registry.ts or deliberately excluded there (an allow list that
 * fails closed), and docs/public/openapi.json must be the generated spec.
 *
 * Regenerate the committed spec with `pnpm openapi:generate`.
 */
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { EXCLUDED_ROUTES, operations } from '@/openapi/registry';
import { PUBLIC_BASE_URL, SPEC_PATH, buildOpenApiSpec, serializeSpec } from '@/openapi/build-spec';

const REPO_ROOT = fileURLToPath(new URL('../../../../', import.meta.url));
const API_DIR = fileURLToPath(new URL('../app/api', import.meta.url));
const SPEC_FILE = join(REPO_ROOT, SPEC_PATH);

/** Methods Next.js serves from a route.ts. OPTIONS is CORS preflight, never documented. */
const HTTP_METHODS = ['GET', 'HEAD', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'] as const;

/** `projects/[projectId]/route.ts` -> `/api/projects/{projectId}`; `[...x]` and `[[...x]]` -> `{x}`. */
function toOpenApiPath(file: string): string {
  const segments = relative(API_DIR, file).split(sep).slice(0, -1);
  return `/api/${segments.map((s) => s.replace(/^\[{1,2}(?:\.\.\.)?(\w+)\]{1,2}$/, '{$1}')).join('/')}`.replace(
    /\/$/,
    '',
  );
}

/**
 * Every HTTP method a route module exports, in any of the forms TypeScript
 * allows: `export [async] function GET`, `export const GET =`,
 * `export const { GET, POST } =` and `export { handler as GET }`.
 */
function exportedMethods(source: string): string[] {
  const names = new Set<string>();
  for (const m of source.matchAll(/export\s+(?:async\s+)?function\s*\*?\s*(\w+)/g)) names.add(m[1]!);
  for (const m of source.matchAll(/export\s+(?:const|let|var)\s+(\w+)/g)) names.add(m[1]!);
  for (const m of source.matchAll(/export\s+(?:(?:const|let|var)\s*)?\{([^}]*)\}/g)) {
    for (const part of m[1]!.split(',')) {
      const name = part.trim().split(/\s+as\s+|\s*:\s*/).pop()?.trim();
      if (name) names.add(name);
    }
  }
  return HTTP_METHODS.filter((method) => names.has(method));
}

function routeFiles(): string[] {
  return readdirSync(API_DIR, { recursive: true, encoding: 'utf8' })
    .filter((f) => f.split(sep).pop() === 'route.ts')
    .map((f) => join(API_DIR, f))
    .sort();
}

/** `get /api/projects/{projectId}` for every served method except OPTIONS. */
function servedRoutes(): string[] {
  return routeFiles().flatMap((file) =>
    exportedMethods(readFileSync(file, 'utf8'))
      .filter((m) => m !== 'OPTIONS')
      .map((m) => `${m.toLowerCase()} ${toOpenApiPath(file)}`),
  );
}

const isExcluded = (route: string) => {
  const path = route.split(' ')[1] ?? '';
  return EXCLUDED_ROUTES.some((e) => path === e.path || path.startsWith(`${e.path}/`));
};

describe('public route allow list', () => {
  const listed = new Set(operations.map((op) => `${op.method} ${op.path}`));

  it('finds the exports of every route module', () => {
    expect(exportedMethods('export async function GET() {}\nexport function POST() {}')).toEqual(['GET', 'POST']);
    expect(exportedMethods('export const { GET, POST } = handlers;')).toEqual(['GET', 'POST']);
    expect(exportedMethods('const h = 1;\nexport { h as PATCH, OPTIONS };')).toEqual(['PATCH', 'OPTIONS']);
    expect(exportedMethods('export const DELETE = wrap(x);')).toEqual(['DELETE']);
    for (const file of routeFiles()) {
      expect(exportedMethods(readFileSync(file, 'utf8')), `no HTTP method found in ${file}`).not.toEqual([]);
    }
  });

  it('classifies every route method: documented as public or deliberately excluded', () => {
    const unclassified = servedRoutes().filter((r) => !listed.has(r) && !isExcluded(r));
    expect(
      unclassified,
      'Document these in src/openapi/registry.ts, or add them to EXCLUDED_ROUTES with a reason',
    ).toEqual([]);
  });

  it('lists only routes the app really serves, none excluded, none twice', () => {
    const served = new Set(servedRoutes());
    expect([...listed].filter((r) => !served.has(r))).toEqual([]);
    expect([...listed].filter(isExcluded)).toEqual([]);
    expect(listed.size).toBe(operations.length);
    expect(new Set(operations.map((o) => o.operationId)).size).toBe(operations.length);
  });
});

describe('generated OpenAPI spec', () => {
  const text = serializeSpec(buildOpenApiSpec());

  it('names only the hosted service and no internal or dashboard-only interface', () => {
    for (const forbidden of [
      '/api/internal',
      '/api/auth',
      '/api/me',
      '/api/scope',
      '/api/sessions',
      '/api/stats',
      '/api/heatmap',
      '/api/toolbar',
      '/api/test-links/',
      'erasure',
      'localhost',
      'infisical',
    ]) {
      expect(text.toLowerCase(), forbidden).not.toContain(forbidden);
    }
    expect(text).not.toMatch(/[\u2013\u2014]/);
    expect(JSON.parse(text).servers).toEqual([{ url: PUBLIC_BASE_URL }]);
  });

  it('declares one accepted credential per operation, and none for the public ones', () => {
    const spec = JSON.parse(text) as { paths: Record<string, Record<string, { security: unknown[] }>> };
    for (const op of operations) {
      const security = spec.paths[op.path]![op.method]!.security;
      expect(security, op.operationId).toEqual(op.auth ? [{ [op.auth]: [] }] : []);
    }
  });

  it(`matches the committed ${SPEC_PATH} (regenerate with \`pnpm openapi:generate\`)`, () => {
    if (process.env.UPDATE_OPENAPI === '1') {
      // Regenerating in CI would turn this check into a no-op.
      expect(process.env.CI, 'UPDATE_OPENAPI must not be set in CI').toBeFalsy();
      writeFileSync(SPEC_FILE, text);
    }
    const committed = readFileSync(SPEC_FILE, 'utf8');
    expect(committed, `${SPEC_PATH} is out of date: run \`pnpm openapi:generate\` and commit it`).toBe(text);
  });
});
