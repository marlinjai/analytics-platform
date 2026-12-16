/**
 * Start, pause and stop each read the experiment, check its status, then
 * write. Another request can change the status in between (a stop racing a
 * resume). Their UPDATEs are guarded by status, so the late one changes
 * nothing and answers 400 instead of reviving or re-completing the experiment.
 */
import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createFakePostgres } from './helpers/fake-postgres';

const { holder } = vi.hoisted(() => ({ holder: { db: null as unknown } }));
vi.mock('@/lib/db', () => ({ getDb: () => holder.db }));
vi.mock('@/lib/auth-api', () => ({
  authenticateRequest: vi.fn(async () => ({ authenticated: true })),
  corsHeaders: () => ({}),
}));

import { POST as start } from '@/app/api/projects/[projectId]/experiments/[experimentId]/start/route';
import { POST as pause } from '@/app/api/projects/[projectId]/experiments/[experimentId]/pause/route';
import { POST as stop } from '@/app/api/projects/[projectId]/experiments/[experimentId]/stop/route';

const projectId = '7a1e9c04-2b3d-4f5e-8a6b-0c9d8e7f6a51';
const experimentId = '9c2b7d10-4e6f-4a8b-b1c3-d5e7f9a1b2c4';
type Row = Record<string, unknown>;

/** A fake whose experiment changes to `becomes` right before the first UPDATE runs. */
function racing(status: string, becomes: Partial<Row>) {
  const fake = createFakePostgres();
  const experiment: Row = {
    id: experimentId,
    project_id: projectId,
    key: 'cta-color',
    name: 'CTA color',
    description: '',
    hypothesis: '',
    status,
    variants: [
      { key: 'control', weight: 50 },
      { key: 'green', weight: 50 },
    ],
    targeting: {},
    min_sessions_per_variant: 100,
    winner_variant: null,
    created_at: new Date('2026-12-01T09:00:00Z'),
    started_at: status === 'draft' ? null : new Date('2026-12-02T09:00:00Z'),
    ended_at: null,
  };
  fake.tables.experiments!.push(experiment);
  fake.tables.experiment_goals!.push({ id: 'g', experiment_id: experimentId, name: 'Buy', is_primary: true });
  let raced = false;
  const db = Object.assign(
    (strings: TemplateStringsArray, ...values: unknown[]) => {
      if (!raced && strings.join('').includes('UPDATE experiments')) {
        raced = true;
        Object.assign(experiment, becomes);
      }
      return fake(strings, ...values);
    },
    { json: fake.json },
  );
  holder.db = db;
  return experiment;
}

const ctx = { params: Promise.resolve({ projectId, experimentId }) };
const post = (action: string, body?: unknown) =>
  new NextRequest(`https://analytics.example.com/api/projects/${projectId}/experiments/${experimentId}/${action}`, {
    method: 'POST',
    ...(body === undefined ? {} : { body: JSON.stringify(body), headers: { 'content-type': 'application/json' } }),
  });

describe('experiment lifecycle under a concurrent change', () => {
  beforeEach(() => vi.clearAllMocks());

  it('a resume that loses to a stop does not revive the completed experiment', async () => {
    const experiment = racing('paused', { status: 'completed', winner_variant: 'green', ended_at: new Date() });
    const res = await start(post('start'), ctx);
    expect(res.status).toBe(400);
    expect((await res.json()).error).toMatch(/status "completed"/);
    expect(experiment.status).toBe('completed');
    expect(experiment.winner_variant).toBe('green');
  });

  it('a stop that loses to another stop does not overwrite the declared winner', async () => {
    const experiment = racing('running', { status: 'completed', winner_variant: 'control', ended_at: new Date() });
    const res = await stop(post('stop', { winnerVariant: 'green' }), ctx);
    expect(res.status).toBe(400);
    expect(experiment.winner_variant).toBe('control');
  });

  it('a pause that loses to a stop leaves the experiment completed', async () => {
    const experiment = racing('running', { status: 'completed', ended_at: new Date() });
    const res = await pause(post('pause'), ctx);
    expect(res.status).toBe(400);
    expect(experiment.status).toBe('completed');
  });

  it('answers 404 when the experiment is deleted in between', async () => {
    racing('running', {});
    const fake = createFakePostgres();
    // Deleted before the guarded UPDATE: the UPDATE and the follow-up read find nothing.
    holder.db = Object.assign((strings: TemplateStringsArray, ...values: unknown[]) => fake(strings, ...values), {
      json: fake.json,
    });
    const res = await pause(post('pause'), ctx);
    expect(res.status).toBe(404);
  });
});
