import { NextResponse } from 'next/server';
import { z } from 'zod';

/**
 * Input guards shared by the API routes, so malformed input answers 4xx
 * instead of reaching Postgres or ClickHouse and coming back as a 500.
 */

const guid = z.guid();

/** True for the textual UUID form Postgres accepts for a `uuid` column. */
export function isUuid(value: string | null | undefined): value is string {
  return typeof value === 'string' && guid.safeParse(value).success;
}

/** The 404 an id that cannot exist gets: the same answer as an unknown one. */
export function notFound(): NextResponse {
  return NextResponse.json({ error: 'Not found' }, { status: 404 });
}

/**
 * Reads a JSON request body. A body that is not valid JSON answers 400, as
 * /api/collect and /api/ingest always did, instead of an unhandled 500.
 */
export async function readJsonBody(
  request: Request,
): Promise<{ ok: true; body: unknown } | { ok: false; response: NextResponse }> {
  try {
    return { ok: true, body: await request.json() };
  } catch {
    return {
      ok: false,
      response: NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 }),
    };
  }
}
