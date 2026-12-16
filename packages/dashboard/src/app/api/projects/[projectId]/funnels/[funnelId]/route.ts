import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { authenticateRequest, corsHeaders } from '@/lib/auth-api';
import { funnelRangeQuerySchema, toUtcIso } from '@/lib/api-schemas';
import { isUuid, notFound } from '@/lib/route-input';
import { computeFunnelResults, type FunnelStep } from '@/lib/queries/funnels';

type Params = { params: Promise<{ projectId: string; funnelId: string }> };

export async function OPTIONS(request: NextRequest) {
  return new NextResponse(null, { status: 204, headers: corsHeaders(request.headers.get('origin')) });
}

export async function GET(request: NextRequest, { params }: Params) {
  const { projectId, funnelId } = await params;
  const authResult = await authenticateRequest(request, projectId);
  if (!authResult.authenticated) {
    return NextResponse.json({ error: authResult.error }, { status: authResult.status });
  }
  if (!isUuid(funnelId)) return notFound();

  const db = getDb();
  const [funnel] = await db`
    SELECT * FROM funnels
    WHERE id = ${funnelId} AND project_id = ${projectId}
  `;

  if (!funnel) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 });
  }

  // Date range from the query (optional, defaults to the last 30 days). A value
  // that is not an ISO 8601 date or timestamp is refused here: ClickHouse would
  // reject it and the caller would get a 500. Accepted forms are normalised to UTC.
  const sp = request.nextUrl.searchParams;
  const range = funnelRangeQuerySchema.safeParse({
    from: sp.get('from') ?? undefined,
    to: sp.get('to') ?? undefined,
  });
  if (!range.success) {
    return NextResponse.json(
      { error: 'Validation failed', details: range.error.issues },
      { status: 400 },
    );
  }
  const from = range.data.from
    ? toUtcIso(range.data.from)
    : new Date(Date.now() - 30 * 86400000).toISOString();
  const to = range.data.to ? toUtcIso(range.data.to) : new Date().toISOString();

  const steps = funnel.steps as FunnelStep[];
  const results = await computeFunnelResults(projectId, steps, { from, to });

  return NextResponse.json({ funnel, results });
}

export async function DELETE(request: NextRequest, { params }: Params) {
  const { projectId, funnelId } = await params;
  const authResult = await authenticateRequest(request, projectId, ['member']);
  if (!authResult.authenticated) {
    return NextResponse.json({ error: authResult.error }, { status: authResult.status });
  }
  if (!isUuid(funnelId)) return notFound();

  const db = getDb();
  const [deleted] = await db`
    DELETE FROM funnels WHERE id = ${funnelId} AND project_id = ${projectId}
    RETURNING id
  `;
  if (!deleted) return notFound();

  return NextResponse.json({ ok: true });
}
