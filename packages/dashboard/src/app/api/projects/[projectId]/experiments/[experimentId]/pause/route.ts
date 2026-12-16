import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { authenticateRequest, corsHeaders } from '@/lib/auth-api';
import { isUuid, lifecycleConflict, notFound } from '@/lib/route-input';

type Params = { params: Promise<{ projectId: string; experimentId: string }> };

export async function OPTIONS(request: NextRequest) {
  return new NextResponse(null, { status: 204, headers: corsHeaders(request.headers.get('origin')) });
}

/**
 * Pauses a running experiment: the tracker's config stops listing it, so no
 * new visitor is assigned a variant. Resume with POST .../start.
 */
export async function POST(request: NextRequest, { params }: Params) {
  const { projectId, experimentId } = await params;
  const authResult = await authenticateRequest(request, projectId, ['member']);
  if (!authResult.authenticated) {
    return NextResponse.json({ error: authResult.error }, { status: authResult.status });
  }
  if (!isUuid(experimentId)) return notFound();

  const db = getDb();

  // Guarded, so a pause racing a stop cannot reopen a completed experiment.
  const [updated] = await db`
    UPDATE experiments
    SET status = 'paused'
    WHERE id = ${experimentId} AND project_id = ${projectId} AND status = 'running'
    RETURNING *
  `;
  if (updated) return NextResponse.json({ experiment: updated });
  return lifecycleConflict(db, projectId, experimentId, 'pause', '"running"');
}
