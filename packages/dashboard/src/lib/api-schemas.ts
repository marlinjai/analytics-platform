/**
 * Request body schemas of the management routes that are not shared with the
 * tracker. They live here, not in the route files, because Next.js allows a
 * route.ts to export only its handlers, and the OpenAPI registry
 * (src/openapi/registry.ts) documents the same schemas the routes validate with.
 */
import { MAX_FLAG_VARIANTS } from '@analytics-platform/shared';
import { z } from 'zod';

const keySchema = z
  .string()
  .min(1)
  .max(128)
  .regex(/^[a-z0-9_-]+$/, 'Key must be lowercase alphanumeric with hyphens or underscores');

const experimentVariantSchema = z.object({
  key: z.string().min(1),
  weight: z.number().min(0).max(100),
  description: z.string().optional().default(''),
});

export const EXPERIMENT_STATUSES = ['draft', 'running', 'paused', 'completed'] as const;

export const createExperimentSchema = z.object({
  key: keySchema,
  name: z.string().min(1).max(128),
  description: z.string().optional().default(''),
  hypothesis: z.string().optional().default(''),
  variants: z.array(experimentVariantSchema).min(2).max(5),
  targeting: z.record(z.string(), z.unknown()).optional().default({}),
  minSessionsPerVariant: z.number().int().min(1).max(100000).optional().default(100),
});

export const updateExperimentSchema = z.object({
  name: z.string().min(1).max(128).optional(),
  description: z.string().optional(),
  hypothesis: z.string().optional(),
  variants: z.array(experimentVariantSchema).min(2).max(5).optional(),
  targeting: z.record(z.string(), z.unknown()).optional(),
  minSessionsPerVariant: z.number().int().min(1).max(100000).optional(),
});

// strict: a misspelled field ({ winner: ... }) is refused instead of silently
// completing the experiment without a winner.
export const stopExperimentSchema = z
  .object({
    winnerVariant: z.string().min(1).optional(),
  })
  .strict();

export const createGoalSchema = z.object({
  name: z.string().min(1).max(128),
  goal_type: z.enum(['pageview', 'custom_event', 'click']),
  target: z.string().min(1), // URL pattern, event name, or CSS selector
  is_primary: z.boolean().optional().default(false),
});

const flagVariantsSchema = z
  .array(z.object({ key: z.string().min(1), weight: z.number().min(0).max(100) }))
  .max(MAX_FLAG_VARIANTS)
  .nullable();

export const createFlagSchema = z.object({
  key: keySchema,
  name: z.string().min(1).max(128),
  enabled: z.boolean().optional().default(false),
  rollout_percentage: z.number().int().min(0).max(100).optional().default(100),
  variants: flagVariantsSchema.optional().default(null),
  targeting: z.record(z.string(), z.unknown()).optional().default({}),
});

export const updateFlagSchema = z.object({
  name: z.string().min(1).max(128).optional(),
  enabled: z.boolean().optional(),
  rollout_percentage: z.number().int().min(0).max(100).optional(),
  variants: flagVariantsSchema.optional(),
  targeting: z.record(z.string(), z.unknown()).optional(),
});

const funnelStepSchema = z.union([
  z.object({ type: z.literal('pageview'), url: z.string().min(1) }),
  z.object({ type: z.literal('custom'), eventName: z.string().min(1) }),
]);

export const createFunnelSchema = z.object({
  name: z.string().min(1).max(128),
  steps: z.array(funnelStepSchema).min(2).max(10),
});

// A date (2026-12-01), a timestamp with Z or an offset, or a timestamp without
// a zone (read as UTC). The route normalises every form to UTC ISO 8601.
const rangeBound = z.union([
  z.iso.datetime({ offset: true }),
  z.iso.datetime({ local: true }),
  z.iso.date(),
]);

export const funnelRangeQuerySchema = z.object({
  from: rangeBound.optional(),
  to: rangeBound.optional(),
});

/** UTC ISO 8601 for a validated range bound; a bound without a zone is UTC. */
export function toUtcIso(bound: string): string {
  const hasZone = /(?:Z|[+-]\d{2}:?\d{2})$/i.test(bound);
  const isDateOnly = /^\d{4}-\d{2}-\d{2}$/.test(bound);
  return new Date(isDateOnly || hasZone ? bound : `${bound}Z`).toISOString();
}

export const createTestLinkSchema = z.object({
  label: z.string().min(1),
  variant: z.string().min(1),
  language: z.string().optional(),
  targetUrl: z.string().min(1),
  autoConsent: z.boolean().optional(),
});

/** Settings are free-form: each key is stored with its JSON value. */
export const settingsBodySchema = z.record(z.string(), z.unknown());
