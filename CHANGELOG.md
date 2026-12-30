# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [Unreleased]

### Security
- **Project keys can only send events.** A project key (`ap_live_`, `ap_test_`) sits in every page that runs the tracker, so any visitor can read it, yet it had admin rights over its own project: it could create and revoke keys, change allowed origins and settings, edit experiments, flags, funnels and test links, and read experiment results. It is now refused (`403`) on every management route; management needs a signed-in session or a company service-account key (`sk_live_`). The skill installed by `lumitra analytics init` uses the service-account key for every management call. Re-running `init` now replaces an outdated skill file (the previous copy is kept as `lumitra.md.bak`) instead of skipping it, so earlier installs pick up the change.

### Changed
- **Dashboard icons are Lucide.** The 28 hand-drawn inline icons now come from `lucide-react`, on the 14, 16 and 20 pixel scale, with one shared navigation list for the sidebar and the mobile menu.
- **`@marlinjai/analytics-core`** 1.0.1, **`@marlinjai/analytics-tracker`** 1.4.1 and **`@marlinjai/analytics-react`** 1.0.1: patch releases with no code change, published through the `publish.yml` workflow to validate the re-created npm Trusted Publisher (OpenID Connect, no token) of each package before npm's validation deadline.

### Added
- **Lumitra Feedback in the dashboard**: a "Feedback" button on every signed-in dashboard page sends a message, optionally with a screenshot, to the feedback service, which mails it to the owner. Tracked visitors' data stays out of the screenshot (replays, heatmaps and the URL picker are blacked out by the widget; the session list, the page tables, the heatmap's page lists, the filter pills and a freshly created API key are masked). Rendered only on https://analytics.lumitra.co, the one origin its publishable key accepts. The shell gains bottom padding so the button never covers a page's last controls.
- **Server-side experiments, Phase 1 (platform foundation)** — backends can now assign variants and emit per-variant events that match the browser tracker's assignment exactly.
  - **`@marlinjai/analytics-core`** — new runtime-agnostic, zero-side-effect package holding the canonical deterministic assignment: `assign(experiment, unitId)` and `evaluateFlag(flag, unitId)`, ported byte-for-byte from the tracker's MurmurHash3 + bucket-by-weight algorithm. A parity test drives the real tracker `ExperimentManager` to prove server and client agree for the same `(experimentKey, unitId)`.
  - **`@marlinjai/analytics-node`** — new Node server SDK (depends on analytics-core): `init()`, `fetchConfig()` with a 60s in-process cache (mirrors the remote-config TTL), `getVariant()` / `getFlag()` (no browser APIs), and `track()` posting to the server-ingest path with the project API key.
  - **Server-ingest route** (`POST /api/ingest`) — accepts events authenticated purely by the project API key with no Origin/CORS gating (server-to-server), requires an explicit caller-supplied `unitId`, and persists `experiment_id` + `variant` to ClickHouse via the existing key-auth, enrich, and insert helpers.
- **Session replay: Canvas/WebGL capture toggle** (`@marlinjai/analytics-tracker` 1.4.0). New tri-state project setting `recordCanvas` ('auto' | 'on' | 'off'), surfaced as a segmented control in dashboard Settings. 'auto' (default) records `<canvas>`/WebGL content only when the page actually has a canvas, so non-canvas pages avoid the much larger canvas payload; 'on' always records, 'off' never. Wired through `GET /api/projects/{id}/config`, `resolveRecordCanvas()` in the tracker, and rrweb's `recordCanvas` option. Only applies when Session Replay is enabled.

### Fixed
- **Pausing an experiment did nothing.** The dashboard's Pause button sent a status the update route ignores, then showed "paused" while the experiment kept running and assigning visitors. New `POST /api/projects/{projectId}/experiments/{experimentId}/pause` (member role) pauses a running experiment, so the tracker config stops listing it; resuming through `start` keeps its original start time instead of resetting it. The experiment page now shows the server's error when start, pause, resume, stop or delete fails, instead of ignoring it.
- **Start, pause and stop are safe against each other.** Each checked the status and then wrote without the check, so a resume racing a stop could revive a completed experiment (still carrying its winner) and serve it again. Their updates are now guarded by status; the request that loses answers 400 with the current status.
- **Test links failed in production.** The `test_links` table was declared only in `postgres-ddl.ts`, which no deployment runs; migration `022-postgres.sql` creates it. A test now fails when a table declared there has no migration.
- **Project reset** passes the project id to ClickHouse as a query parameter instead of writing it into the SQL text.
- **Settings quick-setup snippet** now includes the new key as `apiKey`. Without it every event from the copied snippet answered 401.
- **`@marlinjai/analytics-cli`**: `--version` printed a hardcoded `2.0.0`; it now prints the package's own version. The help text says the account key is a service-account key minted in Lumitra accounts, matching the error message.
- **Page-hide events were lost** (`@marlinjai/analytics-tracker` and the collect route): when a page was hidden or closed, the tracker sent its last batch with `navigator.sendBeacon`, which cannot set the `X-API-Key` header, so `/api/collect` answered 401 while the browser reported the beacon as sent. The beacon now carries the public browser key as `?key=` with a CORS-safelisted `text/plain` body, and `/api/collect` accepts the key from the query when the header is absent. The script served at `/sdk/tracker.js` picks this up with the next dashboard deploy; npm users get it with the next tracker release.
- **Session replay: cross-origin images no longer render blank** (`@marlinjai/analytics-tracker` 1.4.0). rrweb's `inlineImages` drew every `<img>` to a canvas and called `toDataURL()`, which taints the canvas for cross-origin images served without CORS and leaves the replay image blank (the reported "blank product image" symptom). The tracker now records the original `<img src>` (`inlineImages: false`): a plain `<img>` renders cross-origin fine on playback without CORS, and replay payloads shrink. Images whose URL is no longer reachable at playback time are handled by the planned server-side asset-rehosting pipeline (`docs/superpowers/plans/2026-06-25-session-replay-asset-rehosting-pipeline.md`), not by inlining.
- **Session replay: sub-10s sessions are no longer lost** (`@marlinjai/analytics-tracker` 1.3.1). The rrweb chunk buffer only flushed on a 10s interval or when it exceeded 512KB, so consented sessions shorter than ~10s produced zero `replay_chunk` events and never appeared in the Replay tab. The tracker now flushes the buffer on `pagehide` and `visibilitychange: hidden`, and `stopReplay()` flushes-then-clears instead of discarding. Added a public `tracker.flush()` so replay can force a send independent of the batcher's own hide listener.

## [0.7.0] - 2026-04-26

### Added
- **Password reset flow** — `/forgot-password` and `/reset-password` pages with Resend email integration; SHA256-hashed tokens stored in `verification_tokens`, 1-hour expiry
- **CLI: `lumitra analytics init`** — renamed from `lumitra init` for extensible subcommand structure; added `--infisical-path` flag for monorepo Infisical folder support; auto-detects `.infisical.json` and writes secrets to Infisical instead of `.env.local` when present

### Changed
- **Auth adapter** — replaced `@auth/pg-adapter` (incompatible with `postgres` tagged-template client) with a custom adapter using the existing `postgres` client directly
- **NextAuth env vars** — migrated to v5 naming: `AUTH_SECRET`, `AUTH_GITHUB_ID`, `AUTH_GITHUB_SECRET` (old `NEXTAUTH_*` names still work as fallback)
- **ClickHouse migrations** — now run automatically at app startup via the Next.js instrumentation hook (both Postgres and ClickHouse); no manual `migrate.sh` needed in production

### Fixed
- GitHub OAuth `error=Configuration` caused by missing `AUTH_GITHUB_ID`/`AUTH_GITHUB_SECRET` env vars and adapter incompatibility
- `pkceCodeVerifier value could not be parsed` OAuth error caused by missing `AUTH_SECRET` env var
- Next.js build failure caused by module-level `new Resend()` instantiation throwing when `RESEND_API_KEY` is absent at build time
- ClickHouse `Database analytics does not exist` errors — migrations now run at startup

## [0.6.0] - 2026-03-23

### Added
- **A/B testing & experimentation framework** — full experiment lifecycle: create, configure variants, add goals, start/stop, declare winners
- **Feature flags** — boolean flags with percentage-based rollout, targeting rules, and multi-variant support
- **Bayesian statistics engine** — zero-dependency Monte Carlo sampling from Beta posteriors for experiment analysis (probability to be best, lift vs control, 95% credible intervals)
- **Experiment goals** — pageview, custom event, and click-based conversion tracking with primary goal designation
- **Per-variant heatmaps** — ClickHouse materialized views for variant-filtered coordinate and selector heatmaps
- **React SDK** (`@marlinjai/analytics-react`) — `useLumitraVariant`, `useLumitraFlag`, `useLumitraTrack`, `useLumitraIdentify` hooks + `<LumitraVariant>` component
- **CLI** (`@marlinjai/lumitra-cli`) — `lumitra init` command with framework detection, Claude Code skill file generator, and env var scaffolding
- **Unified API authentication** (`auth-api.ts`) — single middleware supporting both NextAuth sessions and X-API-Key header with role-based access control
- **Experiment dashboard UI** — detail page with variant results, conversion charts (Recharts), goal management, start/stop controls
- **Feature flags page** — list, create, toggle, update rollout percentage, delete flags
- **Settings page** — project settings with danger zone (data reset)
- **CodeSnippet component** — syntax-highlighted, copyable integration code blocks
- **Remote config extended** — `GET /api/projects/{id}/config` now serves active experiments and enabled feature flags to the tracker SDK
- **Tracker experiment support** — `ExperimentManager` with deterministic MurmurHash3 variant assignment, sticky sessionStorage, `getVariant()`, `getFlag()`, `identify()` APIs
- **Experiment API routes** — full CRUD + start/stop/results/goals endpoints with Zod validation
- **Feature flags API routes** — CRUD with toggle, rollout percentage, variant management
- **ClickHouse migrations** (006) — `experiment_id` and `variant` columns on events table + 3 materialized views
- **Consent-aware replay** — `enableReplay()` / `disableReplay()` methods on tracker for dynamic cookie consent integration
- **Replay privacy defaults** — rrweb recording now masks all inputs, passwords, emails, and phone fields by default; configurable via `ReplayPrivacy` options
- **`ReplayPrivacy` config type** — `maskAllInputs`, `maskAllText`, `blockSelector`, `maskTextSelector` options
- **Test data seed script** — `scripts/seed-test-events.sh` for local ClickHouse validation

### Changed
- **Median session duration** — overview stats now use `median()` instead of `avg()` to prevent outlier sessions (tabs left open) from skewing the number
- **Stats card label** — "Avg Duration" renamed to "Median Duration"

### Fixed
- **Session replay blank content** — added `inlineStylesheet`, `collectFonts`, `inlineImages` to rrweb recording options to fix cross-origin CSS in replay player

## [0.5.0] - 2026-03-22

### Added
- **GeoIP integration** — enrichment pipeline calls ip-api.com with in-memory 24-hour cache; country stored on every event
- **Country breakdown** — new `GET /api/stats/countries` route + `CountriesTable` component with flag emojis and bar charts
- **Data export** — `GET /api/stats/export?format=csv|json` downloads all stats (pages, sources, browsers, OS, devices, countries) as a single file; export button with dropdown added to Overview header
- **Dashboard filters** — filter state (page, country, browser, OS, device, source) encoded in URL search params for shareable views
- **Click-to-filter** — clicking any row in TopPages, Sources, Countries, Browsers, OS, or Devices tables sets a filter and re-fetches all stats
- **Filter pill bar** — active filters shown as dismissible pills with per-filter X buttons and "Clear all"; disappears when no filters are active
- `CountryRow` and `DashboardFilters` types exported from `@analytics-platform/shared`

### Changed
- All `/api/stats/*` routes accept optional `page`, `country`, `browser`, `os`, `device`, `source` query params (backward compatible)
- All stats query functions in `lib/queries/stats.ts` accept an optional `DashboardFilters` argument
- Overview page grid now includes Countries table alongside Sources, Browsers, OS, and Devices

## [0.4.0] - 2026-03-22

### Added
- Browser extension MVP (Chrome MV3) — heatmap overlay on any page regardless of CSP
- Real-time visitor counter with green pulsing dot (15s polling)
- Auto-refresh toggle for dashboard (30s interval)
- SWR migration for data fetching (replaces raw fetch/useState)
- Team collaboration: invite members, manage roles, accept invitation flow
- Health check endpoint (GET /api/health — Postgres + ClickHouse status)
- CORS OPTIONS preflight handler on /api/heatmap
- Accept-invite page for team invitations

### Changed
- Phase 6 marked complete in roadmap (funnels, scroll depth, rage clicks, calendar, filters)
- Q2 features marked complete (mobile nav, area chart, remote SDK config, skeleton UI, onboarding)

## [0.3.0] - 2026-03-22

### Added
- Production deployment via Terraform (Hetzner + Cloudflare DNS) at analytics.lumitra.co
- Tracker SDK published to npm as @marlinjai/analytics-tracker
- First client integration (Lola Stories landing page)
- Skeleton loading states across all dashboard pages
- 3-step onboarding flow (create project → install tracker → verify events)
- API key rotation workflow
- Traffic sources table with favicons
- Browser, OS, device breakdown tables
- UTM parameter tracking in tracker SDK
- User agent parsing (browser + OS detection)
- 4 new API routes: /stats/sources, /stats/browsers, /stats/os, /stats/devices
- ClickHouse migration tooling (versioned SQL + migrate.sh)
- Tracker bundle size CI check (<5KB gzip)
- 17 new unit tests for /api/collect endpoint (69 total)
- Date range presets: 12h, 24h, 3d added alongside 7d, 30d, 90d
- Copy buttons for project ID and API keys
- Integration snippet shown after API key creation

### Fixed
- bcrypt → bcryptjs for Next.js standalone build compatibility
- NextAuth secureCookie for Caddy reverse proxy authentication
- Middleware callbackUrl using forwarded host instead of container URL
- Login redirect with credentials provider (redirect:false)
- ClickHouse DateTime64 Z suffix in query parameters
- Stats overview query split to fix UNKNOWN_IDENTIFIER error
- CORS headers + OPTIONS preflight on /api/collect
- Tracker credentials:omit to prevent cookie interference
- Settings page crash from API key object rendering
- Missing public directory in Dockerfile build

### Changed
- Revoked API keys hidden by default with "Show revoked" toggle
- Tracker SDK decoupled from @analytics-platform/shared (zero runtime deps)

### Fixed
- Monorepo env loading — single `.env.local` at project root, loaded via `scripts/dev.mjs`
- NextAuth middleware secret handling for Edge runtime
- Root page redirect — authenticated users now land on the dashboard overview

### Changed
- Dashboard dev script uses wrapper (`scripts/dev.mjs`) for centralized env loading
- Seed script falls back to monorepo root `.env` when run standalone
- Heatmap: replaced iframe overlay with toolbar/bookmarklet approach for accurate on-site click visualization
- Heatmap query optimized to use ClickHouse materialized view instead of raw events table

### Added
- Demo page (`packages/demo`) — self-contained HTML landing page with simulated traffic for testing the full analytics pipeline (tracker -> /api/collect -> ClickHouse -> dashboard)
- Toolbar activation page with bookmarklet generator for viewing heatmaps on tracked sites
- Toolbar auth token endpoint (`POST /api/toolbar/token`) for secure cross-origin data access
- Toolbar script injection endpoint (`GET /api/toolbar/script`) with shadow DOM UI
- Toolbar renders heatmap.js overlay directly on the tracked page (no iframe)

### Removed
- `heatmap.js` dependency from dashboard package (loaded via CDN in toolbar script)
- `HeatmapOverlay.tsx` iframe-based component

## [0.1.0] — 2026-03-15

### Added

#### Phase 0: Scaffold
- Monorepo scaffold with pnpm workspaces (`shared`, `tracker`, `dashboard`)
- Shared contract layer: TypeScript types, Zod schemas, ClickHouse + Postgres DDL
- Docker Compose for PostgreSQL 16 + ClickHouse 24
- Commitlint + Husky for conventional commits
- Agent implementation specs (10 agents, 3 phases)

#### Phase 1: Foundation
- Tracker SDK (`@marlinjai/analytics-tracker`) — pageviews, clicks, scroll depth, batching
- Tracker session management with configurable timeout
- Optional rrweb session replay integration (lazy-loaded, zero runtime deps)
- Ingestion API (`POST /api/collect`) with validation, rate limiting, IP hashing
- Shared package Zod schema validation and type exports

#### Phase 2: Backend
- NextAuth v5 authentication (GitHub OAuth + credentials)
- Project CRUD API (`/api/projects`) with membership management
- API key generation and management (`ap_live_` / `ap_test_` prefix format)
- Query APIs: stats overview, timeseries, top pages, heatmap data, session list, replay chunks
- ClickHouse query builders with parameterized queries
- PostgreSQL config tables (users, projects, API keys, memberships)
- Dev user seeding script

#### Phase 3: Dashboard UI
- Analytics overview page — stats cards, timeseries chart (recharts), top pages table
- Heatmap visualization page — canvas overlay with URL selector and device toggle
- Session replay player — rrweb-player with timeline scrubbing
- Session list with cursor pagination and filtering
- Sidebar navigation, project switcher, date range picker
- Responsive dark-themed UI with Tailwind CSS v4

#### Phase 4: Integration & Production
- Dockerfile for standalone Next.js production build
- Production Docker Compose with healthchecks, volumes, restart policies
- Self-hosting documentation (`docs/public/self-hosting.md`)
- Setup script for one-command local development
- Getting started guide (`docs/public/getting-started.md`)
