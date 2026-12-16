import { NextRequest, NextResponse } from 'next/server';
import type postgres from 'postgres';
import { getDb } from '@/lib/db';
import { authenticateRequest, corsHeaders } from '@/lib/auth-api';
import { updateFlagSchema } from '@/lib/api-schemas';
import { isUuid, notFound } from '@/lib/route-input';
import { readJsonBody } from '@/lib/route-input';

type Params = { params: Promise<{ projectId: string; flagId: string }> };

export async function OPTIONS(request: NextRequest) {
  return new NextResponse(null, { status: 204, headers: corsHeaders(request.headers.get('origin')) });
}

export async function GET(request: NextRequest, { params }: Params) {
  const { projectId, flagId } = await params;
  const authResult = await authenticateRequest(request, projectId);
  if (!authResult.authenticated) {
    return NextResponse.json({ error: authResult.error }, { status: authResult.status });
  }
  if (!isUuid(flagId)) return notFound();

  const db = getDb();
  const [flag] = await db`
    SELECT * FROM feature_flags
    WHERE id = ${flagId} AND project_id = ${projectId}
  `;

  if (!flag) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 });
  }

  return NextResponse.json({ flag });
}

export async function PATCH(request: NextRequest, { params }: Params) {
  const { projectId, flagId } = await params;
  const authResult = await authenticateRequest(request, projectId, ['member']);
  if (!authResult.authenticated) {
    return NextResponse.json({ error: authResult.error }, { status: authResult.status });
  }
  if (!isUuid(flagId)) return notFound();

  const json = await readJsonBody(request);
  if (!json.ok) return json.response;
  const body = json.body;
  const parsed = updateFlagSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Validation failed', details: parsed.error.issues },
      { status: 400 },
    );
  }

  const data = parsed.data;
  const db = getDb();

  // Verify flag exists
  const [existing] = await db`
    SELECT * FROM feature_flags
    WHERE id = ${flagId} AND project_id = ${projectId}
  `;
  if (!existing) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 });
  }

  // Apply partial update — only update fields that were explicitly provided
  const [flag] = await db`
    UPDATE feature_flags
    SET name = ${data.name ?? existing.name},
        enabled = ${data.enabled ?? existing.enabled},
        rollout_percentage = ${data.rollout_percentage ?? existing.rollout_percentage},
        variants = ${'variants' in data ? (data.variants !== null ? db.json(data.variants as postgres.JSONValue) : null) : existing.variants},
        targeting = ${'targeting' in data ? db.json(data.targeting as postgres.JSONValue) : existing.targeting},
        updated_at = now()
    WHERE id = ${flagId} AND project_id = ${projectId}
    RETURNING *
  `;

  return NextResponse.json({ flag });
}

export async function DELETE(request: NextRequest, { params }: Params) {
  const { projectId, flagId } = await params;
  const authResult = await authenticateRequest(request, projectId, ['member']);
  if (!authResult.authenticated) {
    return NextResponse.json({ error: authResult.error }, { status: authResult.status });
  }
  if (!isUuid(flagId)) return notFound();

  const db = getDb();
  const [deleted] = await db`
    DELETE FROM feature_flags WHERE id = ${flagId} AND project_id = ${projectId}
    RETURNING id
  `;
  if (!deleted) return notFound();

  return NextResponse.json({ ok: true });
}
