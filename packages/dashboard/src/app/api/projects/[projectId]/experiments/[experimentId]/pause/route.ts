import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { authenticateRequest, corsHeaders } from '@/lib/auth-api';
import { isUuid, notFound } from '@/lib/route-input';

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

  // One statement, so a concurrent stop or start cannot be overwritten.
  const [updated] = await db`
    UPDATE experiments
    SET status = 'paused'
    WHERE id = ${experimentId} AND project_id = ${projectId} AND status = 'running'
    RETURNING *
  `;
  if (updated) return NextResponse.json({ experiment: updated });

  const [experiment] = await db`
    SELECT status FROM experiments
    WHERE id = ${experimentId} AND project_id = ${projectId}
  `;
  if (!experiment) return notFound();

  return NextResponse.json(
    { error: `Cannot pause an experiment with status "${experiment.status}". Must be "running".` },
    { status: 400 },
  );
}
