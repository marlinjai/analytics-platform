/**
 * A project key (ap_live_/ap_test_) is public: it sits in every page that runs
 * the tracker. It may send events and read the public config, and nothing
 * else. These tests prove every management door refuses it, including for the
 * key's OWN project, while a company service-account key still gets through.
 *
 * Mock setup mirrors agent-first-routes.test.ts: no session cookie, so
 * authenticateRequest() takes the X-API-Key path.
 */
import { randomBytes } from 'node:crypto';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { NextRequest } from 'next/server';

const COMPANY_ID = '019f6a89-ea4a-75d4-90ff-4e809491647e';

vi.mock('next/headers', () => ({
  cookies: vi.fn(async () => ({ get: () => undefined })),
}));
vi.mock('@/lib/auth-brain', () => ({
  authBrainClient: { verifySession: vi.fn(async () => null), can: vi.fn(async () => false) },
}));
vi.mock('@/lib/api-key', () => ({ validateApiKey: vi.fn() }));
vi.mock('@/lib/auth-check', () => ({
  lookupCompanyId: vi.fn(async () => COMPANY_ID),
  decideProjectForSession: vi.fn(),
  checkCompanyAccessForSession: vi.fn(),
  checkProjectAccess: vi.fn(),
  checkProjectMembership: vi.fn(),
}));
const dbMock = Object.assign(vi.fn(async () => [] as unknown[]), { json: (v: unknown) => v });
vi.mock('@/lib/db', () => ({ getDb: () => dbMock }));
vi.mock('@/lib/clickhouse', () => ({
  getClickHouse: () => ({ command: vi.fn(async () => undefined), query: vi.fn() }),
}));

import { validateApiKey } from '@/lib/api-key';
import { authenticateRequest } from '@/lib/auth-api';
import { PATCH as projectPATCH, GET as projectGET } from '@/app/api/projects/[projectId]/route';
import { PUT as settingsPUT } from '@/app/api/projects/[projectId]/settings/route';
import { POST as keysPOST, GET as keysGET } from '@/app/api/projects/[projectId]/keys/route';
import { POST as experimentsPOST } from '@/app/api/projects/[projectId]/experiments/route';
import { GET as resultsGET } from '@/app/api/projects/[projectId]/experiments/[experimentId]/results/route';
import { POST as flagsPOST } from '@/app/api/projects/[projectId]/flags/route';

const PROJECT_ID = '550e8400-e29b-41d4-a716-446655440000';
const EXPERIMENT_ID = '660e8400-e29b-41d4-a716-446655440222';
const fakeCredential = (prefix: string) => `${prefix}_${randomBytes(16).toString('hex')}`;
const PROJECT_KEY = fakeCredential('ap_live');
const SERVICE_KEY = fakeCredential('sk_live');

/** A valid project key for THIS project: the most favourable case for the key. */
const ownProjectKey = {
  kind: 'project' as const,
  projectId: PROJECT_ID,
  keyId: 'key-project',
  prefix: 'ap_live_',
};

const adminServiceKey = {
  kind: 'service-account' as const,
  principalId: 'sa-1',
  keyId: 'key-sa',
  companyId: COMPANY_ID,
  appGrants: ['analytics'],
  effectiveRoles: {
    tenant_groups: [],
    tenants: [{ id: COMPANY_ID, role: 'admin', source: 'direct' as const }],
    workspaces: [],
  },
};

function req(path: string, method: string, apiKey: string, body?: unknown): NextRequest {
  return new NextRequest(`http://localhost${path}`, {
    method,
    headers: { 'Content-Type': 'application/json', 'x-api-key': apiKey },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}

const params = { params: Promise.resolve({ projectId: PROJECT_ID }) };
const resultParams = {
  params: Promise.resolve({ projectId: PROJECT_ID, experimentId: EXPERIMENT_ID }),
};
const base = `/api/projects/${PROJECT_ID}`;

beforeEach(() => {
  vi.clearAllMocks();
  dbMock.mockResolvedValue([]);
});

describe('project keys are refused on management routes', () => {
  beforeEach(() => {
    vi.mocked(validateApiKey).mockResolvedValue(ownProjectKey);
  });

  const cases: Array<[string, () => Promise<Response>]> = [
    ['changing allowed origins', () =>
      projectPATCH(req(base, 'PATCH', PROJECT_KEY, { allowedOrigins: ['attacker.example'] }), params)],
    ['reading the project', () => projectGET(req(base, 'GET', PROJECT_KEY), params)],
    ['changing settings', () =>
      settingsPUT(req(`${base}/settings`, 'PUT', PROJECT_KEY, { recordReplay: true }), params)],
    ['creating a key', () =>
      keysPOST(req(`${base}/keys`, 'POST', PROJECT_KEY, { name: 'x', environment: 'live' }), params)],
    ['listing keys', () => keysGET(req(`${base}/keys`, 'GET', PROJECT_KEY), params)],
    ['creating an experiment', () =>
      experimentsPOST(req(`${base}/experiments`, 'POST', PROJECT_KEY, { key: 'x', name: 'x' }), params)],
    ['reading experiment results', () =>
      resultsGET(req(`${base}/experiments/${EXPERIMENT_ID}/results`, 'GET', PROJECT_KEY), resultParams)],
    ['creating a flag', () =>
      flagsPOST(req(`${base}/flags`, 'POST', PROJECT_KEY, { key: 'x', name: 'x' }), params)],
  ];

  for (const [name, call] of cases) {
    it(`refuses ${name} with 403 and touches no data`, async () => {
      const res = await call();
      expect(res.status).toBe(403);
      expect(((await res.json()) as { error: string }).error).toMatch(/only send events/);
      expect(dbMock).not.toHaveBeenCalled();
    });
  }

  it('is refused by authenticateRequest for every role requirement', async () => {
    for (const roles of [undefined, ['viewer'], ['member'], ['admin'], ['owner', 'admin'], ['owner']]) {
      const result = await authenticateRequest(req(base, 'GET', PROJECT_KEY), PROJECT_ID, roles);
      expect(result).toMatchObject({ authenticated: false, status: 403 });
    }
  });
});

describe('service-account keys still manage the project', () => {
  it('may change allowed origins', async () => {
    vi.mocked(validateApiKey).mockResolvedValue(adminServiceKey);
    dbMock.mockResolvedValue([{ id: PROJECT_ID, name: 'Example Shop', domain: 'shop.example.com' }]);
    const res = await projectPATCH(
      req(base, 'PATCH', SERVICE_KEY, { allowedOrigins: ['shop.example.com'] }),
      params,
    );
    expect(res.status).toBe(200);
  });
});
