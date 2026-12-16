import { NextRequest, NextResponse } from 'next/server';
import type postgres from 'postgres';
import { getDb } from '@/lib/db';
import { authenticateRequest, corsHeaders } from '@/lib/auth-api';
import { createExperimentSchema, EXPERIMENT_STATUSES } from '@/lib/api-schemas';
import { readJsonBody } from '@/lib/route-input';

type Params = { params: Promise<{ projectId: string }> };

export async function OPTIONS(request: NextRequest) {
  return new NextResponse(null, { status: 204, headers: corsHeaders(request.headers.get('origin')) });
}

export async function GET(request: NextRequest, { params }: Params) {
  const { projectId } = await params;
  const authResult = await authenticateRequest(request, projectId);
  if (!authResult.authenticated) {
    return NextResponse.json({ error: authResult.error }, { status: authResult.status });
  }

  const db = getDb();

  // Optional status filter via query param
  // An unknown status is refused rather than ignored: ignoring it would answer
  // every experiment, which reads as a filter that matched.
  const statusFilter = request.nextUrl.searchParams.get('status');
  if (statusFilter !== null && !(EXPERIMENT_STATUSES as readonly string[]).includes(statusFilter)) {
    return NextResponse.json(
      { error: `status must be one of ${EXPERIMENT_STATUSES.join(', ')}` },
      { status: 400 },
    );
  }

  let experiments;
  if (statusFilter) {
    experiments = await db`
      SELECT id, project_id, key, name, description, hypothesis, status,
             variants, targeting, created_at, started_at, ended_at, winner_variant, min_sessions_per_variant
      FROM experiments
      WHERE project_id = ${projectId} AND status = ${statusFilter}
      ORDER BY created_at DESC
    `;
  } else {
    experiments = await db`
      SELECT id, project_id, key, name, description, hypothesis, status,
             variants, targeting, created_at, started_at, ended_at, winner_variant, min_sessions_per_variant
      FROM experiments
      WHERE project_id = ${projectId}
      ORDER BY created_at DESC
    `;
  }

  return NextResponse.json({ experiments });
}

export async function POST(request: NextRequest, { params }: Params) {
  const { projectId } = await params;
  const authResult = await authenticateRequest(request, projectId, ['member']);
  if (!authResult.authenticated) {
    return NextResponse.json({ error: authResult.error }, { status: authResult.status });
  }

  const json = await readJsonBody(request);
  if (!json.ok) return json.response;
  const body = json.body;
  const parsed = createExperimentSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Validation failed', details: parsed.error.issues },
      { status: 400 },
    );
  }

  const { key, name, description, hypothesis, variants, targeting, minSessionsPerVariant } = parsed.data;
  const db = getDb();

  // Check for duplicate key within the project
  const [existing] = await db`
    SELECT 1 FROM experiments
    WHERE project_id = ${projectId} AND key = ${key}
    LIMIT 1
  `;
  if (existing) {
    return NextResponse.json(
      { error: 'An experiment with this key already exists in this project' },
      { status: 409 },
    );
  }

  const [experiment] = await db`
    INSERT INTO experiments (project_id, key, name, description, hypothesis, variants, targeting, min_sessions_per_variant)
    VALUES (
      ${projectId},
      ${key},
      ${name},
      ${description},
      ${hypothesis},
      ${db.json(variants as postgres.JSONValue)},
      ${db.json(targeting as postgres.JSONValue)},
      ${minSessionsPerVariant}
    )
    RETURNING *
  `;

  return NextResponse.json({ experiment }, { status: 201 });
}
