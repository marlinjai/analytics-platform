import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { authenticateRequest, corsHeaders } from '@/lib/auth-api';
import { createGoalSchema } from '@/lib/api-schemas';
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

  // Verify experiment belongs to this project
  const [experiment] = await db`
    SELECT id FROM experiments
    WHERE id = ${experimentId} AND project_id = ${projectId}
  `;
  if (!experiment) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 });
  }

  const goals = await db`
    SELECT * FROM experiment_goals
    WHERE experiment_id = ${experimentId}
    ORDER BY created_at ASC
  `;

  return NextResponse.json({ goals });
}

export async function POST(request: NextRequest, { params }: Params) {
  const { projectId, experimentId } = await params;
  const authResult = await authenticateRequest(request, projectId, ['member']);
  if (!authResult.authenticated) {
    return NextResponse.json({ error: authResult.error }, { status: authResult.status });
  }
  if (!isUuid(experimentId)) return notFound();

  const json = await readJsonBody(request);
  if (!json.ok) return json.response;
  const body = json.body;
  const parsed = createGoalSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Validation failed', details: parsed.error.issues },
      { status: 400 },
    );
  }

  const db = getDb();

  // Verify experiment belongs to this project
  const [experiment] = await db`
    SELECT id FROM experiments
    WHERE id = ${experimentId} AND project_id = ${projectId}
  `;
  if (!experiment) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 });
  }

  const { name, goal_type, target, is_primary } = parsed.data;

  // If this goal is primary, unset any existing primary goal
  if (is_primary) {
    await db`
      UPDATE experiment_goals
      SET is_primary = false
      WHERE experiment_id = ${experimentId} AND is_primary = true
    `;
  }

  const [goal] = await db`
    INSERT INTO experiment_goals (experiment_id, name, goal_type, target, is_primary)
    VALUES (${experimentId}, ${name}, ${goal_type}, ${target}, ${is_primary})
    RETURNING *
  `;

  return NextResponse.json({ goal }, { status: 201 });
}
