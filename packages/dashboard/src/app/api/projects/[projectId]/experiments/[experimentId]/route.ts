import { NextRequest, NextResponse } from 'next/server';
import type postgres from 'postgres';
import { getDb } from '@/lib/db';
import { authenticateRequest, corsHeaders } from '@/lib/auth-api';
import { updateExperimentSchema } from '@/lib/api-schemas';
import { isUuid, notFound } from '@/lib/route-input';
import { readJsonBody } from '@/lib/route-input';

type Params = { params: Promise<{ projectId: string; experimentId: string }> };

export async function OPTIONS(request: NextRequest) {
  return new NextResponse(null, { status: 204, headers: corsHeaders(request.headers.get('origin')) });
}

export async function GET(request: NextRequest, { params }: Params) {
  const { projectId, experimentId } = await params;
  const authResult = await authenticateRequest(request, projectId);
  if (!authResult.authenticated) {
    return NextResponse.json({ error: authResult.error }, { status: authResult.status });
  }
  if (!isUuid(experimentId)) return notFound();

  const db = getDb();
  const [experiment] = await db`
    SELECT * FROM experiments
    WHERE id = ${experimentId} AND project_id = ${projectId}
  `;

  if (!experiment) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 });
  }

  // Also fetch associated goals
  const goals = await db`
    SELECT * FROM experiment_goals
    WHERE experiment_id = ${experimentId}
    ORDER BY created_at ASC
  `;

  return NextResponse.json({ experiment, goals });
}

export async function PATCH(request: NextRequest, { params }: Params) {
  const { projectId, experimentId } = await params;
  const authResult = await authenticateRequest(request, projectId, ['member']);
  if (!authResult.authenticated) {
    return NextResponse.json({ error: authResult.error }, { status: authResult.status });
  }
  if (!isUuid(experimentId)) return notFound();

  const json = await readJsonBody(request);
  if (!json.ok) return json.response;
  const body = json.body;
  const parsed = updateExperimentSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Validation failed', details: parsed.error.issues },
      { status: 400 },
    );
  }

  const db = getDb();

  // Verify experiment exists and is editable
  const [existing] = await db`
    SELECT * FROM experiments
    WHERE id = ${experimentId} AND project_id = ${projectId}
  `;
  if (!existing) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 });
  }

  const data = parsed.data;

  // Structural changes (variants, targeting) only allowed on drafts
  if (existing.status !== 'draft' && (data.variants || data.targeting)) {
    return NextResponse.json(
      { error: 'Variants and targeting can only be edited on draft experiments' },
      { status: 400 },
    );
  }

  const [experiment] = await db`
    UPDATE experiments
    SET name = ${data.name ?? existing.name},
        description = ${data.description ?? existing.description},
        hypothesis = ${data.hypothesis ?? existing.hypothesis},
        variants = ${'variants' in data ? db.json(data.variants as postgres.JSONValue) : existing.variants},
        targeting = ${'targeting' in data ? db.json(data.targeting as postgres.JSONValue) : existing.targeting},
        min_sessions_per_variant = ${data.minSessionsPerVariant ?? existing.min_sessions_per_variant}
    WHERE id = ${experimentId} AND project_id = ${projectId}
    RETURNING *
  `;

  return NextResponse.json({ experiment });
}

export async function DELETE(request: NextRequest, { params }: Params) {
  const { projectId, experimentId } = await params;
  const authResult = await authenticateRequest(request, projectId, ['member']);
  if (!authResult.authenticated) {
    return NextResponse.json({ error: authResult.error }, { status: authResult.status });
  }
  if (!isUuid(experimentId)) return notFound();

  const db = getDb();
  const [deleted] = await db`
    DELETE FROM experiments WHERE id = ${experimentId} AND project_id = ${projectId}
    RETURNING id
  `;
  if (!deleted) return notFound();

  return NextResponse.json({ ok: true });
}
