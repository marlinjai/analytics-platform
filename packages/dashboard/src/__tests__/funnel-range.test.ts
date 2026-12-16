import { describe, expect, it } from 'vitest';
import { funnelRangeQuerySchema, toUtcIso } from '@/lib/api-schemas';

describe('funnel date range', () => {
  it.each([
    ['2026-12-01', '2026-12-01T00:00:00.000Z'],
    ['2026-12-01T12:30:00', '2026-12-01T12:30:00.000Z'],
    ['2026-12-01T12:30:00Z', '2026-12-01T12:30:00.000Z'],
    ['2026-12-01T12:30:00+02:00', '2026-12-01T10:30:00.000Z'],
  ])('accepts %s as %s', (input, utc) => {
    expect(funnelRangeQuerySchema.safeParse({ from: input }).success).toBe(true);
    expect(toUtcIso(input)).toBe(utc);
  });

  it.each(['last-week', '2026-13-01', '12/01/2026'])('refuses %s', (input) => {
    expect(funnelRangeQuerySchema.safeParse({ from: input }).success).toBe(false);
  });
});
