/**
 * Builds the OpenAPI 3.1 document of the public API from `registry.ts`.
 * Deterministic on purpose (no dates, no versions read at run time) so the
 * committed `docs/public/openapi.json` only changes when the contract does.
 */
import { z } from 'zod';
import { errorSchema, operations, type ApiOperation, type Auth, type Role, type Tag } from './registry';

type JsonSchema = Record<string, unknown>;

/** Path of the generated spec, relative to the repository root. */
export const SPEC_PATH = 'docs/public/openapi.json';

export const PUBLIC_BASE_URL = 'https://analytics.lumitra.co';

/** Formats whose meaning is standard; zod's spelled-out regular expression for them only adds noise. */
const STANDARD_FORMATS = new Set(['uuid', 'date-time', 'uri']);

function dropRedundantPatterns(node: unknown): void {
  if (Array.isArray(node)) {
    node.forEach(dropRedundantPatterns);
  } else if (node && typeof node === 'object') {
    const record = node as JsonSchema;
    if (typeof record.format === 'string' && STANDARD_FORMATS.has(record.format)) delete record.pattern;
    Object.values(record).forEach(dropRedundantPatterns);
  }
}

function toSchema(schema: z.ZodType, io: 'input' | 'output'): JsonSchema {
  const json = z.toJSONSchema(schema, {
    io,
    unrepresentable: 'throw',
    target: 'draft-2020-12',
  }) as JsonSchema;
  delete json.$schema;
  dropRedundantPatterns(json);
  return json;
}

function parameters(op: ApiOperation): JsonSchema[] {
  const out: JsonSchema[] = [];
  for (const [location, object] of [
    ['path', op.params],
    ['query', op.query],
  ] as const) {
    if (!object) continue;
    const json = toSchema(object, 'input');
    const properties = (json.properties ?? {}) as Record<string, JsonSchema>;
    const required = new Set((json.required as string[] | undefined) ?? []);
    for (const [name, schema] of Object.entries(properties)) {
      const { description, ...rest } = schema;
      out.push({
        name,
        in: location,
        required: location === 'path' || required.has(name),
        ...(description ? { description } : {}),
        schema: rest,
      });
    }
  }
  return out;
}

const SECURITY_SCHEME: Record<Auth, string> = {
  projectKey: 'projectKey',
  serviceAccountKey: 'serviceAccountKey',
};

const ROLE_TEXT: Record<Role, string> = {
  viewer: 'Any role in the company (viewer and up).',
  member: 'The **member** role or higher in the company.',
  admin: 'The **admin** or **owner** role in the company.',
};

function operation(op: ApiOperation): JsonSchema {
  const responses: JsonSchema = {};
  for (const [status, response] of Object.entries(op.responses)) {
    const content = response.schema
      ? { 'application/json': { schema: toSchema(response.schema, 'output') } }
      : undefined;
    responses[status] = { description: response.description, ...(content ? { content } : {}) };
  }

  const description = [op.description, op.role ? `Requires: ${ROLE_TEXT[op.role]}` : undefined]
    .filter(Boolean)
    .join('\n\n');
  const params = parameters(op);
  const body = op.body
    ? {
        requestBody: {
          required: !op.bodyOptional,
          content: {
            'application/json': {
              schema: toSchema(op.body, 'input'),
              ...(op.bodyExample ? { example: op.bodyExample } : {}),
            },
          },
        },
      }
    : {};

  return {
    operationId: op.operationId,
    tags: [op.tag],
    summary: op.summary,
    ...(description ? { description } : {}),
    security: op.auth ? [{ [SECURITY_SCHEME[op.auth]]: [] }] : [],
    ...(params.length ? { parameters: params } : {}),
    ...body,
    responses,
  };
}

const TAGS: Array<{ name: Tag; description: string }> = [
  { name: 'Ingestion', description: 'Send events from a browser or a backend, with a project key.' },
  { name: 'Config', description: 'The configuration the tracker loads on start. Public.' },
  { name: 'Projects', description: 'Create and manage projects, their tracker settings and their data.' },
  { name: 'Keys', description: 'Project keys, which the browser tracker and backends send events with.' },
  { name: 'Experiments', description: 'A/B tests: variants, goals, start and stop, results.' },
  { name: 'Flags', description: 'Feature flags with gradual rollout and variants.' },
  { name: 'Funnels', description: 'Step sequences and how many sessions complete them.' },
  { name: 'Test links', description: 'Links that pin a variant for testers.' },
  { name: 'Service', description: 'Service status.' },
];

export function buildOpenApiSpec(): JsonSchema {
  const paths: Record<string, Record<string, JsonSchema>> = {};
  for (const op of operations) {
    (paths[op.path] ??= {})[op.method] = operation(op);
  }

  return {
    openapi: '3.1.0',
    info: {
      title: 'Lumitra Analytics API',
      version: '1',
      description:
        'Web analytics with experiments and feature flags. Every key goes in the `X-API-Key` header.\n\n' +
        '- A **project key** (`ap_live_` or `ap_test_`) sends events. It is public by design, since it sits in every page that runs the tracker, so it can do nothing else.\n' +
        '- A **service-account key** (`sk_live_`) of your company, issued in your Lumitra account, manages projects, keys, experiments, flags, funnels and test links. ' +
        'What it may do follows its role in the company.\n\n' +
        'Errors answer a JSON body with an `error` message.',
    },
    servers: [{ url: PUBLIC_BASE_URL }],
    tags: TAGS,
    paths,
    components: {
      securitySchemes: {
        projectKey: {
          type: 'apiKey',
          in: 'header',
          name: 'X-API-Key',
          description: 'A project key (`ap_live_` or `ap_test_`). Sends events only.',
        },
        serviceAccountKey: {
          type: 'apiKey',
          in: 'header',
          name: 'X-API-Key',
          description: 'A company service-account key (`sk_live_`) from your Lumitra account.',
        },
      },
      schemas: { Error: toSchema(errorSchema, 'output') },
    },
  };
}

/** The spec as it is written to disk: two-space JSON with a final newline. */
export function serializeSpec(spec: JsonSchema = buildOpenApiSpec()): string {
  return `${JSON.stringify(spec, null, 2)}\n`;
}
