import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { authenticateRequest, corsHeaders } from '@/lib/auth-api';
import { stopExperimentSchema } from '@/lib/api-schemas';
import { isUuid, lifecycleConflict, notFound } from '@/lib/route-input';

type Params = { params: Promise<{ projectId: string; experimentId: string }> };

export async function OPTIONS(request: NextRequest) {
  return new NextResponse(null, { status: 204, headers: corsHeaders(request.headers.get('origin')) });
}

export async function POST(request: NextRequest, { params }: Params) {
  const { projectId, experimentId } = await params;
  const authResult = await authenticateRequest(request, projectId, ['member']);
  if (!authResult.authenticated) {
    return NextResponse.json({ error: authResult.error }, { status: authResult.status });
  }
  if (!isUuid(experimentId)) return notFound();

  // The body is optional. When one is sent it must be valid: a winnerVariant
  // that fails validation used to be dropped silently, completing the
  // experiment without the winner the caller named.
  const text = await request.text();
  let winnerVariant: string | null = null;
  if (text.trim() !== '') {
    let body: unknown;
    try {
      body = JSON.parse(text);
    } catch {
      return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
    }
    const parsed = stopExperimentSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Validation failed', details: parsed.error.issues },
        { status: 400 },
      );
    }
    winnerVariant = parsed.data.winnerVariant ?? null;
  }

  const db = getDb();

  const [experiment] = await db`
    SELECT * FROM experiments
    WHERE id = ${experimentId} AND project_id = ${projectId}
  `;

  if (!experiment) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 });
  }

  if (experiment.status !== 'running' && experiment.status !== 'paused') {
    return NextResponse.json(
      { error: `Cannot stop an experiment with status "${experiment.status}". Must be "running" or "paused".` },
      { status: 400 },
    );
  }

  const variantKeys = (experiment.variants as Array<{ key: string }>).map((v) => v.key);
  if (winnerVariant !== null && !variantKeys.includes(winnerVariant)) {
    return NextResponse.json(
      { error: `winnerVariant must be one of the experiment's variants: ${variantKeys.join(', ')}` },
      { status: 400 },
    );
  }

  const [updated] = await db`
    UPDATE experiments
    SET status = 'completed',
        ended_at = now(),
        winner_variant = ${winnerVariant}
    WHERE id = ${experimentId} AND project_id = ${projectId} AND status IN ('running', 'paused')
    RETURNING *
  `;
  // Guarded, so a stop racing another stop or a delete cannot complete twice.
  if (!updated) return lifecycleConflict(db, projectId, experimentId, 'stop', '"running" or "paused"');

  return NextResponse.json({ experiment: updated });
}
