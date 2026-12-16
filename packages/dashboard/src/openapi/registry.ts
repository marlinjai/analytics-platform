/**
 * The public HTTP API as data: every route a customer's code may call with a
 * key, with the zod schemas of its input and of its answers.
 * `docs/public/openapi.json` is generated from this list (see `build-spec.ts`),
 * and two tests keep the list honest:
 *
 * - `openapi-routes.test.ts` fails when a route.ts exports a method that is
 *   neither listed here nor in `EXCLUDED_ROUTES` (an allow list that fails
 *   closed), when a listed route does not exist, and when the committed spec
 *   differs from the generated one;
 * - `openapi-conformance.test.ts` calls every listed operation in-process and
 *   strict-parses each answer with the schema listed here.
 *
 * Request bodies reuse the schemas the routes validate with. Descriptions may
 * use Markdown (the docs hub renders it; raw HTML is dropped).
 */
import { z } from 'zod';
import {
  createApiKeySchema,
  createProjectSchema,
  eventBatchSchema,
  serverEventBatchSchema,
  updateProjectSchema,
} from '@analytics-platform/shared';
import {
  EXPERIMENT_STATUSES,
  createExperimentSchema,
  createFlagSchema,
  createFunnelSchema,
  createGoalSchema,
  createTestLinkSchema,
  funnelRangeQuerySchema,
  settingsBodySchema,
  stopExperimentSchema,
  updateExperimentSchema,
  updateFlagSchema,
} from '@/lib/api-schemas';

/**
 * Routes that are deliberately not public, each with the reason. A path
 * excludes every route below it. Anything else under /api must be listed.
 */
export const EXCLUDED_ROUTES: ReadonlyArray<{ path: string; reason: string }> = [
  { path: '/api/auth', reason: 'sign-in flow of the dashboard' },
  { path: '/api/internal', reason: 'signed machine-to-machine webhooks' },
  { path: '/api/me', reason: 'the signed-in dashboard user' },
  { path: '/api/scope', reason: 'active-company switch of a dashboard session' },
  { path: '/api/sessions', reason: 'session replays; dashboard session only' },
  { path: '/api/stats', reason: 'dashboard charts; session cookie only' },
  { path: '/api/heatmap', reason: 'heatmap viewer of the dashboard and extension' },
  { path: '/api/toolbar', reason: 'on-page toolbar of a signed-in user' },
  {
    // Resolves a QA link code for one consuming app. It is behind the session
    // middleware (not in its public matcher), returns links of every project
    // without a key, and its shape was made for that one app: not a stable
    // public contract.
    path: '/api/test-links/{code}',
    reason: 'QA link resolver; session-gated, not a stable contract',
  },
];

const uuid = z.uuid();
const timestamp = z.iso.datetime().meta({ description: 'ISO 8601 timestamp, UTC.' });
const json = z.record(z.string(), z.unknown());

export const errorSchema = z
  .object({
    error: z.string().meta({ description: 'What went wrong, in plain words.' }),
    details: z
      .array(
        z.looseObject({ code: z.string(), path: z.array(z.union([z.string(), z.number()])), message: z.string() }),
      )
      .optional()
      .meta({ description: 'For `Validation failed`: one entry per invalid field.' }),
  })
  .strict()
  .meta({ example: { error: 'Not found' } });

const okSchema = z.object({ ok: z.literal(true) }).strict();

const projectSchema = z
  .object({
    id: uuid,
    name: z.string(),
    domain: z.string(),
    allowed_origins: z.array(z.string()).meta({
      description: 'Origins /api/collect accepts events from. Empty: every origin.',
    }),
    company_id: uuid,
    created_at: timestamp,
    updated_at: timestamp,
  })
  .strict()
  .meta({
    example: {
      id: '3f6c1a52-8d4e-4b7a-9c21-5e8f0a7d6b13',
      name: 'Example Shop',
      domain: 'shop.example.com',
      allowed_origins: ['shop.example.com'],
      company_id: '7a1e9c04-2b3d-4f5e-8a6b-0c9d8e7f6a51',
      created_at: '2026-12-15T09:00:00.000Z',
      updated_at: '2026-12-15T09:00:00.000Z',
    },
  });

const keyBase = {
  id: uuid,
  project_id: uuid,
  prefix: z.string().meta({ description: 'The first characters of the key, to recognise it.' }),
  label: z.string(),
  created_at: timestamp,
};
const keySchema = z
  .object({ ...keyBase, last_used_at: timestamp.nullable(), revoked_at: timestamp.nullable() })
  .strict();

const variantSchema = z
  .object({ key: z.string(), weight: z.number(), description: z.string().optional() })
  .strict();

const experimentSchema = z
  .object({
    id: uuid,
    project_id: uuid,
    key: z.string(),
    name: z.string(),
    description: z.string().nullable(),
    hypothesis: z.string().nullable(),
    status: z.enum(EXPERIMENT_STATUSES),
    variants: z.array(variantSchema),
    targeting: json.nullable(),
    min_sessions_per_variant: z.number().int(),
    winner_variant: z.string().nullable(),
    created_at: timestamp,
    started_at: timestamp.nullable(),
    ended_at: timestamp.nullable(),
  })
  .strict()
  .meta({
    example: {
      id: 'b2d4f6a8-1c3e-4a5b-8d7f-9e0a1b2c3d4e',
      project_id: '3f6c1a52-8d4e-4b7a-9c21-5e8f0a7d6b13',
      key: 'checkout-button',
      name: 'Checkout button colour',
      description: '',
      hypothesis: 'A green button raises checkouts.',
      status: 'draft',
      variants: [
        { key: 'control', weight: 50, description: '' },
        { key: 'green', weight: 50, description: '' },
      ],
      targeting: {},
      min_sessions_per_variant: 100,
      winner_variant: null,
      created_at: '2026-12-15T09:00:00.000Z',
      started_at: null,
      ended_at: null,
    },
  });

const goalSchema = z
  .object({
    id: uuid,
    experiment_id: uuid,
    name: z.string(),
    goal_type: z.enum(['pageview', 'custom_event', 'click']),
    target: z.string().meta({ description: 'URL pattern, event name or CSS selector.' }),
    is_primary: z.boolean().nullable(),
    created_at: timestamp,
  })
  .strict();

const flagVariants = z
  .array(z.object({ key: z.string(), weight: z.number() }).strict())
  .nullable()
  .meta({ description: 'null for a plain on/off flag.' });
const flagListItem = z
  .object({
    id: uuid,
    project_id: uuid,
    key: z.string(),
    name: z.string(),
    enabled: z.boolean(),
    rollout_percentage: z.number().int().nullable(),
    variants: flagVariants,
    targeting: json.nullable(),
    created_at: timestamp,
    updated_at: timestamp,
  })
  .strict();
const flagSchema = flagListItem.extend({ description: z.string().nullable() }).strict();

const funnelStep = z.union([
  z.object({ type: z.literal('pageview'), url: z.string() }).strict(),
  z.object({ type: z.literal('custom'), eventName: z.string() }).strict(),
]);
const funnelListItem = z
  .object({ id: uuid, name: z.string(), steps: z.array(funnelStep), created_at: timestamp })
  .strict();
const funnelSchema = funnelListItem.extend({ project_id: uuid }).strict();

const testLinkSchema = z
  .object({
    id: uuid,
    code: z.string(),
    label: z.string(),
    variant: z.string(),
    language: z.string(),
    target_url: z.string(),
    auto_consent: z.boolean(),
    active: z.boolean(),
    created_at: timestamp,
  })
  .strict();

const check = z.enum(['ok', 'error']);
const health = (status: z.ZodType = z.enum(['healthy', 'degraded'])) =>
  z.object({ status, checks: z.object({ postgres: check, clickhouse: check }).strict() }).strict();

const settingsSchema = json.meta({
  description: 'Every stored setting with its JSON value. Defaults are not included.',
});

export type Auth = 'projectKey' | 'serviceAccountKey';
export type Role = 'viewer' | 'member' | 'admin';
export type Tag =
  | 'Ingestion'
  | 'Config'
  | 'Projects'
  | 'Keys'
  | 'Experiments'
  | 'Flags'
  | 'Funnels'
  | 'Test links'
  | 'Service';

export interface ApiResponse {
  description: string;
  /** JSON body schema. Omitted for an empty body. */
  schema?: z.ZodType;
}

export interface ApiOperation {
  operationId: string;
  method: 'get' | 'post' | 'put' | 'patch' | 'delete';
  /** OpenAPI path, `{param}` style. */
  path: string;
  tag: Tag;
  summary: string;
  description?: string;
  /** The one credential accepted. Omitted: no authentication. */
  auth?: Auth;
  /** Minimum company role of a service-account key. */
  role?: Role;
  params?: z.ZodObject;
  query?: z.ZodObject;
  body?: z.ZodType;
  /** A body that may be left out entirely. */
  bodyOptional?: boolean;
  bodyExample?: unknown;
  responses: Record<number, ApiResponse>;
}

const err = (description: string): ApiResponse => ({ description, schema: errorSchema });
const E400 = err(
  'Invalid input: `Validation failed` lists each invalid field in `details`; a body that is not JSON answers `Invalid JSON body`.',
);
const E401 = err('No `X-API-Key` header, or the key is unknown or revoked.');
const E403 = err(
  'The key is a project key (`ap_live_`, `ap_test_`), which can only send events; the company has no access to Analytics; or the key\'s role in the company is below the one this operation needs.',
);
const E404 = (what?: string) =>
  err(
    `No project with this id in the key's company${what ? `, or no ${what} with this id in the project` : ''}. A project of another company answers 404 as well.`,
  );
const E409 = (what: string) => err(`The project already has ${what} with this key.`);
const E429 = err('More than 100 requests in a minute with this key. Retry a minute later.');
const E500 = err('The events could not be stored. Retry later; the batch was not stored.');

const projectParams = z.object({ projectId: uuid });
const experimentParams = projectParams.extend({ experimentId: uuid });
const flagParams = projectParams.extend({ flagId: uuid });
const funnelParams = projectParams.extend({ funnelId: uuid });

/** The common answers of a project-scoped management operation. */
function managed(
  ok: Record<number, ApiResponse>,
  extra: Record<number, ApiResponse> = {},
  what?: string,
): Record<number, ApiResponse> {
  return { ...ok, ...extra, 401: E401, 403: E403, 404: E404(what) };
}

const res = (description: string, schema: z.ZodType): Record<number, ApiResponse> => ({
  200: { description, schema },
});
const created = (description: string, schema: z.ZodType): Record<number, ApiResponse> => ({
  201: { description, schema },
});
const deleted = (what: string) => res(`The ${what} is deleted.`, okSchema);

/** A management operation: a service-account key with at least `role`. */
const svc = (role: Role) => ({ auth: 'serviceAccountKey' as const, role });

const P = '/api/projects/{projectId}';
const EXP = `${P}/experiments/{experimentId}`;

const projectExample = { name: 'Example Shop', domain: 'shop.example.com' };
const updateProject = (method: 'patch' | 'put'): ApiOperation => ({
  operationId: method === 'patch' ? 'updateProject' : 'replaceProject',
  method,
  path: P,
  tag: 'Projects',
  summary: method === 'patch' ? 'Update a project' : 'Update a project (PUT)',
  description:
    (method === 'put' ? 'Same as `PATCH`: only the fields sent change. ' : '') +
    'Fields left out keep their value; `allowedOrigins: []` lets every origin send events again.',
  ...svc('admin'),
  params: projectParams,
  body: updateProjectSchema,
  bodyExample: { allowedOrigins: ['shop.example.com', '*.shop.example.com'] },
  responses: managed(res('The updated project.', z.object({ project: projectSchema }).strict()), {
    400: E400,
  }),
});

export const operations: ApiOperation[] = [
  {
    operationId: 'collectEvents',
    method: 'post',
    path: '/api/collect',
    tag: 'Ingestion',
    summary: 'Send browser events',
    description:
      'The endpoint the browser tracker sends to: a batch of 1 to 50 events. The body may be gzip-compressed (`Content-Encoding: gzip`). ' +
      'Every event must carry the project id of the key. When the project has allowed origins, a request whose `Origin` (or `Referer`) is not one of them is ' +
      'answered 204 and its events are dropped, so a staging site can run the tracker without counting.',
    auth: 'projectKey',
    query: z.object({
      key: z.string().optional().meta({
        description:
          'The project key, for browser beacons (`navigator.sendBeacon`), which cannot set headers. Use the `X-API-Key` header otherwise.',
      }),
    }),
    body: eventBatchSchema,
    bodyExample: [
      {
        type: 'pageview',
        projectId: '3f6c1a52-8d4e-4b7a-9c21-5e8f0a7d6b13',
        sessionId: 'f1e2d3c4',
        timestamp: 1765789200000,
        url: 'https://shop.example.com/pricing',
        title: 'Pricing',
      },
    ],
    responses: {
      200: {
        description: 'The events are stored.',
        schema: z
          .object({ ok: z.literal(true), accepted: z.number().int(), dropped: z.literal(0) })
          .strict(),
      },
      204: { description: 'The origin is not allowed for this project; the events were dropped.' },
      400: E400,
      401: E401,
      403: err(
        'The key is a company service-account key (use a project key), or an event names another project than the key.',
      ),
      429: E429,
      500: E500,
    },
  },
  {
    operationId: 'ingestEvents',
    method: 'post',
    path: '/api/ingest',
    tag: 'Ingestion',
    summary: 'Send server events',
    description:
      'For backends (the Node.js software development kit (SDK) uses it): a batch of 1 to 50 custom events, without origin checks. `unitId` is a stable id of the user or account ' +
      'the event belongs to; it groups the events like a session and attributes them to an experiment variant.',
    auth: 'projectKey',
    body: serverEventBatchSchema,
    bodyExample: [
      { eventName: 'order_completed', unitId: 'customer-1042', experimentId: 'checkout-button', variant: 'green' },
    ],
    responses: {
      200: {
        description: 'The events are stored.',
        schema: z.object({ ok: z.literal(true), accepted: z.number().int() }).strict(),
      },
      400: E400,
      401: E401,
      403: err('The key is a company service-account key; use a project key.'),
      429: E429,
      500: E500,
    },
  },
  {
    operationId: 'getProjectConfig',
    method: 'get',
    path: `${P}/config`,
    tag: 'Config',
    summary: 'Get the tracker configuration',
    description:
      'What the tracker loads on start: the settings merged over their defaults, the enabled flags and the running experiments. ' +
      'Needs no key and is not limited by allowed origins. Cached for 60 seconds.',
    params: projectParams,
    responses: {
      200: {
        description: 'The configuration.',
        schema: z
          .object({
            config: json.meta({
              description:
                'Defaults `replay: false`, `heatmap: true`, `scrollDepth: true`, `recordCanvas: "auto"`, overridden by the stored settings.',
            }),
            flags: z.array(
              z
                .object({
                  key: z.string(),
                  enabled: z.literal(true),
                  rolloutPercentage: z.number().int().nullable(),
                  variants: flagVariants,
                })
                .strict(),
            ),
            experiments: z.array(
              z.object({ id: uuid, key: z.string(), variants: z.array(variantSchema) }).strict(),
            ),
          })
          .strict(),
      },
      404: err('No project with this id.'),
    },
  },
  {
    operationId: 'listProjects',
    method: 'get',
    path: '/api/projects',
    tag: 'Projects',
    summary: 'List projects',
    description: "The projects of the key's company, newest first.",
    ...svc('viewer'),
    query: z.object({
      domain: z.string().optional().meta({ description: 'Only the projects with this exact domain.' }),
    }),
    responses: {
      ...res('The projects.', z.object({ projects: z.array(projectSchema) }).strict()),
      401: E401,
      403: E403,
    },
  },
  {
    operationId: 'createProject',
    method: 'post',
    path: '/api/projects',
    tag: 'Projects',
    summary: 'Create a project',
    description:
      "`companyId` must be the key's own company. Create a project key next (`POST /api/projects/{projectId}/keys`) for the tracker.",
    ...svc('admin'),
    body: createProjectSchema,
    bodyExample: { ...projectExample, companyId: '7a1e9c04-2b3d-4f5e-8a6b-0c9d8e7f6a51' },
    responses: {
      ...created('The new project.', z.object({ project: projectSchema }).strict()),
      400: E400,
      401: E401,
      403: err(
        "A project key; a company without access to Analytics; or `companyId` is not the key's company, or the key is not an admin there.",
      ),
    },
  },
  {
    operationId: 'getProject',
    method: 'get',
    path: P,
    tag: 'Projects',
    summary: 'Get a project',
    ...svc('viewer'),
    params: projectParams,
    responses: managed(res('The project.', z.object({ project: projectSchema }).strict())),
  },
  updateProject('patch'),
  updateProject('put'),
  {
    operationId: 'deleteProject',
    method: 'delete',
    path: P,
    tag: 'Projects',
    summary: 'Delete a project',
    description:
      'Deletes the project with its keys, settings, experiments, flags, funnels and test links. Its stored events are not deleted; use the reset operation first.',
    ...svc('admin'),
    params: projectParams,
    responses: managed(deleted('project')),
  },
  {
    operationId: 'getSettings',
    method: 'get',
    path: `${P}/settings`,
    tag: 'Projects',
    summary: 'Get the tracker settings',
    ...svc('viewer'),
    params: projectParams,
    responses: managed(res('The stored settings.', z.object({ settings: settingsSchema }).strict())),
  },
  {
    operationId: 'updateSettings',
    method: 'put',
    path: `${P}/settings`,
    tag: 'Projects',
    summary: 'Change tracker settings',
    description:
      'Stores each key of the body with its value; keys not sent keep their value. Known keys: `replay`, `heatmap`, `scrollDepth` (booleans) and `recordCanvas` (`auto`, `on` or `off`).',
    ...svc('admin'),
    params: projectParams,
    body: settingsBodySchema,
    bodyExample: { replay: true, recordCanvas: 'off' },
    responses: managed(
      res(
        'Every stored setting after the change.',
        z.object({ ok: z.literal(true), settings: settingsSchema }).strict(),
      ),
      { 400: err('The body is not a JSON object.') },
    ),
  },
  {
    operationId: 'resetProjectData',
    method: 'delete',
    path: `${P}/reset`,
    tag: 'Projects',
    summary: 'Delete all collected data',
    description:
      'Deletes every stored event of the project. **This cannot be undone.** The deletion runs in the background and completes within seconds.',
    ...svc('admin'),
    params: projectParams,
    responses: managed(
      res('The deletion has started.', z.object({ ok: z.literal(true), message: z.string() }).strict()),
    ),
  },
  {
    operationId: 'listKeys',
    method: 'get',
    path: `${P}/keys`,
    tag: 'Keys',
    summary: 'List project keys',
    description: 'Revoked keys are included, with `revoked_at` set. The full key is never shown again.',
    ...svc('viewer'),
    params: projectParams,
    responses: managed(res('The keys, newest first.', z.object({ keys: z.array(keySchema) }).strict())),
  },
  {
    operationId: 'createKey',
    method: 'post',
    path: `${P}/keys`,
    tag: 'Keys',
    summary: 'Create a project key',
    description:
      'A project key sends events. It is public by design (it sits in every page that runs the tracker), so it cannot manage anything. `fullKey` is returned only here: store it now.',
    ...svc('admin'),
    params: projectParams,
    body: createApiKeySchema.omit({ projectId: true }),
    bodyExample: { label: 'Website', environment: 'live' },
    responses: managed(
      created(
        'The new key.',
        z.object({ key: z.object({ ...keyBase, fullKey: z.string() }).strict() }).strict(),
      ),
      { 400: E400 },
    ),
  },
  {
    operationId: 'revokeKey',
    method: 'delete',
    path: `${P}/keys/{keyId}`,
    tag: 'Keys',
    summary: 'Revoke a project key',
    description: 'Events sent with the key are refused from now on.',
    ...svc('admin'),
    params: projectParams.extend({ keyId: uuid }),
    responses: managed(res('The key is revoked.', okSchema), {}, 'unrevoked key'),
  },
  {
    operationId: 'listExperiments',
    method: 'get',
    path: `${P}/experiments`,
    tag: 'Experiments',
    summary: 'List experiments',
    ...svc('viewer'),
    params: projectParams,
    query: z.object({ status: z.enum(EXPERIMENT_STATUSES).optional() }),
    responses: managed(
      res('The experiments, newest first.', z.object({ experiments: z.array(experimentSchema) }).strict()),
      { 400: err('`status` is not one of the experiment statuses.') },
    ),
  },
  {
    operationId: 'createExperiment',
    method: 'post',
    path: `${P}/experiments`,
    tag: 'Experiments',
    summary: 'Create an experiment',
    description:
      'Creates a draft with 2 to 5 variants. Add a goal, then start it. Variant weights are relative shares of the traffic.',
    ...svc('member'),
    params: projectParams,
    body: createExperimentSchema,
    bodyExample: {
      key: 'checkout-button',
      name: 'Checkout button colour',
      variants: [
        { key: 'control', weight: 50 },
        { key: 'green', weight: 50 },
      ],
    },
    responses: managed(
      created('The new draft.', z.object({ experiment: experimentSchema }).strict()),
      { 400: E400, 409: E409('an experiment') },
    ),
  },
  {
    operationId: 'getExperiment',
    method: 'get',
    path: EXP,
    tag: 'Experiments',
    summary: 'Get an experiment',
    ...svc('viewer'),
    params: experimentParams,
    responses: managed(
      res(
        'The experiment with its goals.',
        z.object({ experiment: experimentSchema, goals: z.array(goalSchema) }).strict(),
      ),
      {},
      'experiment',
    ),
  },
  {
    operationId: 'updateExperiment',
    method: 'patch',
    path: EXP,
    tag: 'Experiments',
    summary: 'Update an experiment',
    description: '`variants` and `targeting` can only change while the experiment is a draft.',
    ...svc('member'),
    params: experimentParams,
    body: updateExperimentSchema,
    bodyExample: { hypothesis: 'A green button raises checkouts by 5 percent.' },
    responses: managed(
      res('The updated experiment.', z.object({ experiment: experimentSchema }).strict()),
      { 400: err('Invalid input, or `variants` or `targeting` sent for an experiment that is no longer a draft.') },
      'experiment',
    ),
  },
  {
    operationId: 'deleteExperiment',
    method: 'delete',
    path: EXP,
    tag: 'Experiments',
    summary: 'Delete an experiment',
    description: 'Deletes the experiment and its goals. Collected events keep their variant.',
    ...svc('member'),
    params: experimentParams,
    responses: managed(deleted('experiment'), {}, 'experiment'),
  },
  {
    operationId: 'listGoals',
    method: 'get',
    path: `${EXP}/goals`,
    tag: 'Experiments',
    summary: 'List the goals of an experiment',
    ...svc('viewer'),
    params: experimentParams,
    responses: managed(
      res('The goals, oldest first.', z.object({ goals: z.array(goalSchema) }).strict()),
      {},
      'experiment',
    ),
  },
  {
    operationId: 'createGoal',
    method: 'post',
    path: `${EXP}/goals`,
    tag: 'Experiments',
    summary: 'Add a goal',
    description:
      'What counts as a conversion: a page view whose URL matches `target` (`%` matches any characters), a custom event named `target`, or a click on the Cascading Style Sheets (CSS) selector `target`. ' +
      'Results are computed for the primary goal (`is_primary`), else for the oldest; a new primary goal replaces the previous one.',
    ...svc('member'),
    params: experimentParams,
    body: createGoalSchema,
    bodyExample: { name: 'Checkout', goal_type: 'pageview', target: '%/checkout/done%', is_primary: true },
    responses: managed(
      created('The new goal.', z.object({ goal: goalSchema }).strict()),
      { 400: E400 },
      'experiment',
    ),
  },
  {
    operationId: 'startExperiment',
    method: 'post',
    path: `${EXP}/start`,
    tag: 'Experiments',
    summary: 'Start an experiment',
    description: 'Starts a draft or resumes a paused experiment, keeping the start time of a resumed one. It needs at least one goal.',
    ...svc('member'),
    params: experimentParams,
    responses: managed(
      res('The running experiment.', z.object({ experiment: experimentSchema }).strict()),
      { 400: err('The experiment is not a draft or paused, or it has no goal.') },
      'experiment',
    ),
  },
  {
    operationId: 'pauseExperiment',
    method: 'post',
    path: `${EXP}/pause`,
    tag: 'Experiments',
    summary: 'Pause an experiment',
    description:
      'Pauses a running experiment: the tracker config stops listing it, so no new visitor gets a variant. ' +
      'Resume it with the start operation; its start time is kept.',
    ...svc('member'),
    params: experimentParams,
    responses: managed(
      res('The paused experiment.', z.object({ experiment: experimentSchema }).strict()),
      { 400: err('The experiment is not running.') },
      'experiment',
    ),
  },
  {
    operationId: 'stopExperiment',
    method: 'post',
    path: `${EXP}/stop`,
    tag: 'Experiments',
    summary: 'Stop an experiment',
    description: 'Completes a running or paused experiment. The body is optional; `winnerVariant` records the winning variant.',
    ...svc('member'),
    params: experimentParams,
    body: stopExperimentSchema,
    bodyOptional: true,
    bodyExample: { winnerVariant: 'green' },
    responses: managed(
      res('The completed experiment.', z.object({ experiment: experimentSchema }).strict()),
      {
        400: err(
          'Invalid input, a `winnerVariant` that is not one of the variants, or an experiment that is not running or paused.',
        ),
      },
      'experiment',
    ),
  },
  {
    operationId: 'getExperimentResults',
    method: 'get',
    path: `${EXP}/results`,
    tag: 'Experiments',
    summary: 'Get experiment results',
    description:
      'A Bayesian analysis of the production events for the primary goal: per variant the sessions, conversions, conversion rate, lift over the first variant (the control) ' +
      'and the probability to be the best.',
    ...svc('viewer'),
    params: experimentParams,
    responses: managed(
      res(
        'The results and the goal they are computed for.',
        z
          .object({
            results: z
              .object({
                experimentId: uuid,
                status: z.enum(['needs_data', 'not_significant', 'significant']),
                variants: z.array(
                  z
                    .object({
                      key: z.string(),
                      sessions: z.number().int(),
                      conversions: z.number().int(),
                      conversionRate: z.number(),
                      liftVsControl: z.number().nullable().meta({ description: 'Percent; null for the control.' }),
                      probabilityToBeBest: z.number().min(0).max(1),
                      credibleInterval: z
                        .tuple([z.number(), z.number()])
                        .meta({ description: '95 percent credible interval of the conversion rate.' }),
                    })
                    .strict(),
                ),
                totalSessions: z.number().int(),
                minimumSampleReached: z.boolean(),
                recommendation: z.string(),
              })
              .strict(),
            goal: goalSchema.pick({ id: true, name: true, goal_type: true, target: true }).strict(),
          })
          .strict(),
      ),
      { 400: err('The experiment has no goal.') },
      'experiment',
    ),
  },
  {
    operationId: 'listFlags',
    method: 'get',
    path: `${P}/flags`,
    tag: 'Flags',
    summary: 'List feature flags',
    ...svc('viewer'),
    params: projectParams,
    responses: managed(res('The flags, newest first.', z.object({ flags: z.array(flagListItem) }).strict())),
  },
  {
    operationId: 'createFlag',
    method: 'post',
    path: `${P}/flags`,
    tag: 'Flags',
    summary: 'Create a feature flag',
    description:
      'A flag is off until `enabled` is true. `rollout_percentage` is the share of visitors that get it; `variants` turn it into a multivariate flag.',
    ...svc('member'),
    params: projectParams,
    body: createFlagSchema,
    bodyExample: { key: 'new-search', name: 'New search', enabled: true, rollout_percentage: 20 },
    responses: managed(created('The new flag.', z.object({ flag: flagSchema }).strict()), {
      400: E400,
      409: E409('a flag'),
    }),
  },
  {
    operationId: 'getFlag',
    method: 'get',
    path: `${P}/flags/{flagId}`,
    tag: 'Flags',
    summary: 'Get a feature flag',
    ...svc('viewer'),
    params: flagParams,
    responses: managed(res('The flag.', z.object({ flag: flagSchema }).strict()), {}, 'flag'),
  },
  {
    operationId: 'updateFlag',
    method: 'patch',
    path: `${P}/flags/{flagId}`,
    tag: 'Flags',
    summary: 'Update a feature flag',
    description: 'Only the fields sent change; `variants: null` makes it an on/off flag again.',
    ...svc('member'),
    params: flagParams,
    body: updateFlagSchema,
    bodyExample: { rollout_percentage: 100 },
    responses: managed(res('The updated flag.', z.object({ flag: flagSchema }).strict()), { 400: E400 }, 'flag'),
  },
  {
    operationId: 'deleteFlag',
    method: 'delete',
    path: `${P}/flags/{flagId}`,
    tag: 'Flags',
    summary: 'Delete a feature flag',
    ...svc('member'),
    params: flagParams,
    responses: managed(deleted('flag'), {}, 'flag'),
  },
  {
    operationId: 'listFunnels',
    method: 'get',
    path: `${P}/funnels`,
    tag: 'Funnels',
    summary: 'List funnels',
    ...svc('viewer'),
    params: projectParams,
    responses: managed(res('The funnels, newest first.', z.object({ funnels: z.array(funnelListItem) }).strict())),
  },
  {
    operationId: 'createFunnel',
    method: 'post',
    path: `${P}/funnels`,
    tag: 'Funnels',
    summary: 'Create a funnel',
    description: '2 to 10 steps, each a page view of an exact URL or a custom event, counted in order within a session.',
    ...svc('member'),
    params: projectParams,
    body: createFunnelSchema,
    bodyExample: {
      name: 'Checkout',
      steps: [
        { type: 'pageview', url: 'https://shop.example.com/cart' },
        { type: 'custom', eventName: 'order_completed' },
      ],
    },
    responses: managed(created('The new funnel.', z.object({ funnel: funnelSchema }).strict()), { 400: E400 }),
  },
  {
    operationId: 'getFunnel',
    method: 'get',
    path: `${P}/funnels/{funnelId}`,
    tag: 'Funnels',
    summary: 'Get a funnel with its results',
    description:
      'Counts production sessions in the range, by default the last 30 days. `from` and `to` take an ISO 8601 date (`2026-12-01`) or timestamp; a timestamp without a zone is read as UTC.',
    ...svc('viewer'),
    params: funnelParams,
    query: funnelRangeQuerySchema,
    responses: managed(
      res(
        'The funnel and the sessions that reached each step.',
        z
          .object({
            funnel: funnelSchema,
            results: z.array(
              z
                .object({
                  stepIndex: z.number().int(),
                  label: z.string(),
                  sessions: z.number().int(),
                  conversionRate: z.number().meta({ description: 'Percent of the first step.' }),
                  dropoffRate: z.number().meta({ description: 'Percent lost since the previous step.' }),
                })
                .strict(),
            ),
          })
          .strict(),
      ),
      { 400: err('`from` or `to` is not an ISO 8601 date or timestamp.') },
      'funnel',
    ),
  },
  {
    operationId: 'deleteFunnel',
    method: 'delete',
    path: `${P}/funnels/{funnelId}`,
    tag: 'Funnels',
    summary: 'Delete a funnel',
    ...svc('member'),
    params: funnelParams,
    responses: managed(deleted('funnel'), {}, 'funnel'),
  },
  {
    operationId: 'listTestLinks',
    method: 'get',
    path: `${P}/test-links`,
    tag: 'Test links',
    summary: 'List test links',
    ...svc('viewer'),
    params: projectParams,
    responses: managed(res('The test links, newest first.', z.object({ links: z.array(testLinkSchema) }).strict())),
  },
  {
    operationId: 'createTestLink',
    method: 'post',
    path: `${P}/test-links`,
    tag: 'Test links',
    summary: 'Create a test link',
    description:
      'A link for quality assurance (QA) testers that pins a variant. The code is generated; `language` defaults to `de`, `autoConsent` to true.',
    ...svc('member'),
    params: projectParams,
    body: createTestLinkSchema,
    bodyExample: { label: 'QA green button', variant: 'green', language: 'en', targetUrl: 'https://shop.example.com/' },
    responses: managed(created('The new link.', z.object({ link: testLinkSchema }).strict()), { 400: E400 }),
  },
  {
    operationId: 'deleteTestLink',
    method: 'delete',
    path: `${P}/test-links`,
    tag: 'Test links',
    summary: 'Delete a test link',
    ...svc('member'),
    params: projectParams,
    query: z.object({ id: uuid.meta({ description: 'The id of the link.' }) }),
    responses: managed(deleted('test link'), { 400: err('No `id` query parameter.') }, 'test link'),
  },
  {
    operationId: 'health',
    method: 'get',
    path: '/api/health',
    tag: 'Service',
    summary: 'Health check',
    description: 'Reports whether the event and configuration databases answer. Needs no key.',
    query: z.object({
      strict: z.enum(['true']).optional().meta({ description: '`true`: answer 503 instead of 200 when degraded.' }),
    }),
    responses: {
      200: { description: 'The service is up; `status` is `degraded` when a database does not answer.', schema: health() },
      503: { description: 'Degraded, with `strict=true`. Same body as 200.', schema: health(z.literal('degraded')) },
    },
  },
];
