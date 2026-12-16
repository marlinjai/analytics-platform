# Lumitra Analytics

Hosted website analytics at https://analytics.lumitra.co: pageviews, click heatmaps, scroll depth, session replay, A/B experiments, feature flags and funnels. Sign-in is with a Lumitra account.

Documentation for users of the service: https://docs.lumitra.co/analytics

This repository holds the service and its client packages. The packages are public on npm; the service is operated by Lumitra and is not offered for self-hosting (its sign-in depends on Lumitra's account service).

## Client packages (npm)

| Package                                            | What it is                                                                                                                                                                                              |
| -------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [`@marlinjai/analytics-tracker`](packages/tracker) | Browser tracker: pageviews, clicks and scroll after consent, session replay, client-side experiments and flags. Bundle kept under a 6 KB gzip budget (checked in CI by `scripts/check-bundle-size.sh`). |
| [`@marlinjai/analytics-react`](packages/react)     | React hooks (`useLumitraVariant`, `useLumitraFlag`, `useLumitraTrack`, ...), server helpers (`/server`) and a Next.js middleware (`/middleware`) for flicker-free server-side variants.                 |
| [`@marlinjai/analytics-node`](packages/node)       | Node server SDK: server-side experiment assignment, feature flags and event ingest.                                                                                                                     |
| [`@marlinjai/analytics-core`](packages/core)       | Runtime-agnostic deterministic assignment shared by the tracker and the server SDKs.                                                                                                                    |
| [`@marlinjai/analytics-cli`](packages/cli)         | `lumitra analytics init`: creates a project and key with a company account key and writes the environment variables.                                                                                    |

Generated API reference for these packages: https://docs.lumitra.co/analytics/sdk/reference

## Service packages (private)

| Package              | What it is                                                                                          |
| -------------------- | --------------------------------------------------------------------------------------------------- |
| `packages/dashboard` | Next.js app: dashboard, ingestion (`/api/collect`, `/api/ingest`), public config and management API |
| `packages/shared`    | Types, zod schemas, ClickHouse and PostgreSQL migrations                                            |
| `packages/extension` | Chrome extension: heatmap overlay for any site                                                      |
| `packages/demo`      | Test page with a traffic simulator                                                                  |

## Architecture

```
Browser (tracker)   -> POST /api/collect -> ClickHouse (events, 12-month retention)
Server (Node SDK)   -> POST /api/ingest  -> ClickHouse
Dashboard (Next.js) -> query APIs        -> ClickHouse and PostgreSQL (projects, keys, experiments)
Sign-in             -> Lumitra accounts (auth-brain)
```

| Layer        | Technology                               |
| ------------ | ---------------------------------------- |
| Tracker      | TypeScript, rrweb (optional, for replay) |
| Dashboard    | Next.js 15, React 19, Tailwind CSS v4    |
| Event store  | ClickHouse 24                            |
| Config store | PostgreSQL 16                            |
| Sign-in      | Lumitra accounts (auth-brain)            |

## Development

Local development needs access to Lumitra's secrets manager (Infisical) and a Lumitra account; see [AGENTS.md](AGENTS.md) for commands and [docs/internal](docs/internal) for the internal setup notes.

```bash
pnpm install
./scripts/setup.sh   # start the local databases and apply schemas
pnpm dev
pnpm test            # unit tests (vitest)
pnpm typecheck
pnpm lint
```

## License

MIT
