<!-- aos:generated sha256=b8b46fab3dc058262b20825feffcd28c08783c6d2133f03c81b6ff2732312459: this file is written by the Agentic OS (os.lumitra.co), do not edit it by hand. Use `aos roadmap` or os.lumitra.co. -->
# Roadmap

## Phase 0: Scaffold (complete)
- [x] Monorepo structure + root configs <!-- aos:LUM-713 -->
- [x] Shared contract layer (types, schemas, DDL) <!-- aos:LUM-714 -->
- [x] Tracker SDK stub <!-- aos:LUM-715 -->
- [x] Dashboard stub (Next.js) <!-- aos:LUM-716 -->
- [x] Docker Compose (Postgres + ClickHouse) <!-- aos:LUM-717 -->
- [x] Clearify docs + agent specs <!-- aos:LUM-718 -->
- [x] ERP suite integration <!-- aos:LUM-719 -->

## Phase 1: Foundation (complete)
- [x] Shared package tests + validation (Agent 1: shared-build) <!-- aos:LUM-720 -->
- [x] Tracker: pageviews, clicks, scroll, batching (Agent 2: tracker-core) <!-- aos:LUM-721 -->
- [x] Tracker: rrweb session replay integration (Agent 3: tracker-replay) <!-- aos:LUM-722 -->
- [x] API: ingestion endpoint POST /api/collect (Agent 4: api-ingestion) <!-- aos:LUM-723 -->

## Phase 2: Backend (complete)
- [x] API: stats, heatmap, session, replay query routes (Agent 5: api-queries) <!-- aos:LUM-724 -->
- [x] API: project + API key CRUD (Agent 6: api-projects) <!-- aos:LUM-725 -->
- [x] Dashboard: NextAuth authentication (Agent 7: dashboard-auth) <!-- aos:LUM-726 -->

## Phase 3: Dashboard UI (complete)
- [x] Analytics overview page — charts, stats cards, top pages (Agent 8: dashboard-overview) <!-- aos:LUM-727 -->
- [x] Heatmap visualization page — toolbar/bookmarklet activation page (Agent 9, refactored) <!-- aos:LUM-728 -->
- [x] Session replay player page — rrweb-player (Agent 10: dashboard-replay) <!-- aos:LUM-729 -->

## Phase 4: Integration & Production (complete)
- [x] Wire SDK modules end-to-end (tracker -> ingestion -> queries -> dashboard) <!-- aos:LUM-730 -->
- [x] Dockerfile for dashboard (production build) <!-- aos:LUM-731 -->
- [x] Docker Compose tuning (healthchecks, volumes, restart policies) <!-- aos:LUM-732 -->
- [x] Self-hosting guide documentation <!-- aos:LUM-733 -->
- [x] Install script (one-command setup) <!-- aos:LUM-734 -->
- [x] Production hardening (rate limiting, CORS, CSP headers) <!-- aos:LUM-735 -->
- [x] README finalization <!-- aos:LUM-736 -->
- [x] Terraform deployment module (Hetzner + Cloudflare DNS) <!-- aos:LUM-737 -->
- [x] Production deployment at analytics.lumitra.co <!-- aos:LUM-738 -->
- [x] Tracker SDK published to npm (@marlinjai/analytics-tracker) <!-- aos:LUM-739 -->
- [x] First client integration (Lola Stories landing page) <!-- aos:LUM-740 -->

### Production fixes (2026-03-20/21)
- [x] TypeScript build errors (toolbar-token types, missing public dir) <!-- aos:LUM-741 -->
- [x] bcrypt → bcryptjs for Next.js standalone compatibility <!-- aos:LUM-742 -->
- [x] NextAuth secureCookie:true for Caddy reverse proxy <!-- aos:LUM-743 -->
- [x] Middleware callbackUrl using forwarded host instead of container URL <!-- aos:LUM-744 -->
- [x] Login page redirect:false for credentials provider <!-- aos:LUM-745 -->
- [x] ClickHouse auth password sync between .env and compose <!-- aos:LUM-746 -->
- [x] ClickHouse DateTime64 Z suffix stripping in queries <!-- aos:LUM-747 -->
- [x] Stats overview query split (UNKNOWN_IDENTIFIER fix) <!-- aos:LUM-748 -->
- [x] CORS headers on /api/collect + OPTIONS preflight handler <!-- aos:LUM-749 -->
- [x] Tracker credentials:omit to prevent cookie interference <!-- aos:LUM-750 -->
- [x] Settings page crash (API key object rendering) <!-- aos:LUM-751 -->
- [x] Revoked keys hidden by default + copy buttons + integration snippet <!-- aos:LUM-752 -->
- [x] Date range presets (12h, 24h, 3d, 7d, 30d, 90d) <!-- aos:LUM-753 -->
- [x] Project ID visible + copyable in settings <!-- aos:LUM-754 -->

## Phase 5: Polish & Reliability (complete)
- [x] Heatmap: refactor from iframe overlay to toolbar/bookmarklet approach <!-- aos:LUM-755 -->
- [x] Heatmap query optimization (use materialized view) <!-- aos:LUM-756 -->
- [x] Dashboard empty states (no projects, no data) <!-- aos:LUM-757 -->
- [x] Settings page (project list, API key management) <!-- aos:LUM-758 -->
- [x] End-to-end integration tests (17 unit tests for /api/collect, 69 total) <!-- aos:LUM-759 -->
- [x] Tracker SDK bundle size CI check (<5KB gzip) <!-- aos:LUM-760 -->
- [x] ClickHouse schema migration tooling (versioned SQL + migrate.sh) <!-- aos:LUM-761 -->
- [x] ClickHouse + Postgres migrations run automatically at app startup (instrumentation hook) <!-- aos:LUM-762 -->
- [x] Loading states and skeleton UI across all dashboard pages <!-- aos:LUM-763 -->
- [x] API key rotation workflow <!-- aos:LUM-764 -->
- [x] Onboarding flow (step-by-step first project + tracker setup) <!-- aos:LUM-765 -->
- [x] Password reset flow (Resend email, SHA256-hashed tokens, 1-hour expiry) <!-- aos:LUM-766 -->
- [x] GitHub OAuth via NextAuth v5 (custom Postgres adapter, AUTH_GITHUB_* env vars) <!-- aos:LUM-767 -->
- [x] CLI: `lumitra analytics init` with Infisical auto-detection and `--infisical-path` for monorepo support <!-- aos:LUM-768 -->

## Phase 6: Analytics Depth (in progress)
- [x] Web analytics: UTM tracking, referrer parsing <!-- aos:LUM-769 -->
- [x] Geographic data (GeoIP via ip-api.com with in-memory cache; country breakdown table + flag emojis) <!-- aos:LUM-770 -->
- [x] Device/browser/OS breakdowns (parse user agent server-side) <!-- aos:LUM-771 -->
- [x] Traffic sources table (referrers grouped by domain) <!-- aos:LUM-772 -->
- [x] Funnel analysis — funnels page with step builder and drop-off visualization <!-- aos:LUM-773 -->
- [x] Scroll depth heatmap — quartile bars per page on heatmap page <!-- aos:LUM-774 -->
- [x] Rage click detection — table on heatmap page (3+ clicks in 2s) <!-- aos:LUM-775 -->
- [x] Engagement zones — element-level click aggregation (shipped 2026-03-22 in 2383d04: EngagementZonesTable on the heatmap page)
  See: docs/superpowers/plans/2026-03-22-side-panel-engagement-zones.md <!-- aos:LUM-776 -->
- [x] Data export (CSV and JSON via /api/stats/export; export button in dashboard header) <!-- aos:LUM-777 -->
- [x] Custom date ranges with calendar picker (two-click range selection) <!-- aos:LUM-778 -->
- [x] Dashboard filters (browser, OS, country, page, source, device) — URL-encoded for shareable views <!-- aos:LUM-779 -->
- [x] Click-to-filter (click any table row to filter entire dashboard) <!-- aos:LUM-780 -->

### Q2 Features (complete)
- [x] Mobile navigation (hamburger + slide-out drawer) <!-- aos:LUM-781 -->
- [x] Area chart with gradient fill, smooth curves, custom tooltip <!-- aos:LUM-782 -->
- [x] Remote SDK configuration (project_settings table + toggle UI in Settings) <!-- aos:LUM-783 -->
- [x] Skeleton loading states across all pages <!-- aos:LUM-784 -->
- [x] 3-step onboarding flow (create project → install tracker → verify events) <!-- aos:LUM-785 -->
- [x] API key rotation workflow <!-- aos:LUM-786 -->

## Phase 7: Real-time & Scale
- [x] Real-time dashboard (WebSocket not needed — polling works; live visitor counter + auto-refresh toggle) <!-- aos:LUM-787 -->
- [ ] Edge ingestion (Cloudflare Workers) for lower latency (2026-10-23) <!-- aos:LUM-788 -->
- [ ] ClickHouse cluster / multi-region deployment (2026-10-23) <!-- aos:LUM-789 -->
- [ ] Alerting (anomaly detection, threshold alerts) (2026-10-23) <!-- aos:LUM-790 -->
- [ ] Server-side experiments: continuous-metric statistics + flow-canvas experiment surface (2026-10-23). Phase 1 (Node SDK, shared deterministic assignment, server-ingest route) shipped; the flow-canvas overlay/authoring UI lives in `@lola/flowmap`, a `lola-stories` package, so that half is blocked on lola-stories, which is dormant pending an offboarding decision.
  See: docs/superpowers/plans/2026-06-08-server-side-experiments-and-flow-canvas-surface.md <!-- aos:LUM-791 -->
- [ ] Session replay asset rehosting: wire the existing extract/rewrite/SSRF-guard pipeline into the ingest path (2026-10-23). Phase 0 (tracker no longer inlines cross-origin images) shipped; Phase 1's core modules landed but nothing calls them yet. **The storage half is now done**: the Cloudflare R2 bucket `lumitra-replay-assets` exists in the EU jurisdiction (data residency for first-party customer content), is managed by Terraform in `infra/deployments/lumitra-replay-assets` (imported 2026-09-20, plan clean), and its public custom domain `replay-assets.lumitra.co` is active and verified serving a probe object over HTTPS. What is left here is the code (the R2 adapter, enqueueing on ingest, the fetch worker, the read-time rewrite) only. **The credential is done too, as of 2026-09-20**: Marlin minted the bucket-scoped Cloudflare R2 token `analytics-replay-assets` (Object Read and Write, applied to `lumitra-replay-assets` only) and it is live in the analytics Infisical project (`45b9c32b-3deb-42ef-ad8a-9a931b86c01a`, prod, root path) as `R2_ACCESS_KEY_ID` and `R2_SECRET_ACCESS_KEY`. Verified without ever reading the value: a write through that key landed in the bucket and downloaded over `replay-assets.lumitra.co` at the right size, and the same key is refused (HTTP 403) on `storage-brain-files-eu` and `linkforge-qr-images-eu`, so its blast radius really is one bucket. The non-secret configuration is complete as well: `R2_ENDPOINT` (the EU host `<account>.eu.r2.cloudflarestorage.com`, which is the only host an EU-jurisdiction bucket answers on), `R2_REPLAY_ASSETS_BUCKET` and `REPLAY_ASSETS_CDN_BASE`. So this line is now purely a code task.
  See: docs/superpowers/plans/2026-06-25-session-replay-asset-rehosting-pipeline.md <!-- aos:LUM-792 -->

## Phase 8: Browser Extension (in progress)
- [x] Chrome extension MVP — heatmap overlay on any page (WXT + React + Shadow DOM) <!-- aos:LUM-793 -->
- [x] Extension auth flow (toolbar token stored in chrome.storage.local) <!-- aos:LUM-794 -->
- [x] Extension popup (project picker, date range, device toggle) <!-- aos:LUM-795 -->
- [x] Content script with bundled heatmap.js (no CDN, CSP-safe) <!-- aos:LUM-796 -->
- [x] SPA navigation handling (persist overlay across client-side routing) <!-- aos:LUM-797 -->
- [x] Side panel for full analytics view alongside any page (shipped 2026-03-22 in d464749: Chrome Side Panel with live engagement zones and heatmap controls)
  See: docs/superpowers/plans/2026-03-22-side-panel-engagement-zones.md <!-- aos:LUM-798 -->
- [x] Scroll depth + rage click overlays in extension (shipped 2026-03-22 in 38227a7: Clicks/Scroll/Rage overlay modes in the content script) <!-- aos:LUM-799 -->
- [ ] Chrome Web Store + Firefox Add-ons publishing (2026-10-23) <!-- aos:LUM-800 -->
- [ ] Cross-browser support (Chrome, Firefox, Edge via webextension-polyfill) (2026-10-23)
See: docs/superpowers/plans/2026-03-22-browser-extension.md (in-progress: Phase 1 MVP shipped, Phases 2-3 above still open) <!-- aos:LUM-801 -->

## v2 (Deferred from MVP)
- [x] A/B testing & experimentation — shipped in full, client-side and server-side. See docs/superpowers/plans/2026-03-22-ab-testing-experimentation.md (completed) <!-- aos:LUM-802 -->
- [ ] Mouse move heatmap — cursor tracking with throttled sampling (2026-10-23) <!-- aos:LUM-803 -->
- [ ] Retention cohorts (2026-10-23) <!-- aos:LUM-804 -->
- [ ] Multi-tenant SaaS mode with billing (2026-10-23) <!-- aos:LUM-805 -->
- [ ] Error tracking (2026-10-23) <!-- aos:LUM-806 -->
- [ ] Custom dashboards / saved reports (2026-10-23) <!-- aos:LUM-807 -->
- [ ] AI-powered insights + anomaly detection (2026-10-23) <!-- aos:LUM-808 -->
- [ ] Team collaboration (invitations, roles, shared dashboards) (2026-10-23) <!-- aos:LUM-809 -->

## Dogfood for Lumitra Feedback

- [ ] Lumitra Feedback in the signed-in dashboard: a floating "Feedback" button
      on every dashboard page, sending to the feedback service's "Analytics
      (dogfood)" project, which mails founder@ (go-live stage 4 of the feedback
      service; its two-week "no lost delivery" gate is tracked on the
      feedback-service roadmap). Screenshots keep tracked visitors' data out:
      replays, heatmaps and the URL picker are blacked out by the widget, and
      the session list, the page tables, the heatmap's page lists, the filter
      pills and a fresh API key are masked. Anonymous and without a privacy
      link while only the owner and Lumitra staff hold the app. Lands once the
      project's email channel is confirmed (the confirmation mail is limited
      to one per day per address and company). (2026-11-17) <!-- aos:LUM-810 -->

## Leftovers (work-down session 9a, 2026-09-10)

Items from the fleet-wide backlog sweep that belong to this repo but need
Marlin's decision, a secret value, a production change, or are bigger than a
mechanical pass. See `~/software-dev/knowledge-base/backlog/intents/` for the
full source notes.

- [ ] Mint an auth-brain company-scoped service-account key to replace the
      retired local `account_api_keys`, then set `LUMITRA_ACCOUNT_KEY` in
      `packages/cli` and the skill-template it emits (2026-10-10). Open: mint
      the key in auth-brain (plaintext returned once) and store it in
      Infisical without printing it, after first confirming that the Lola
      Stories company key is still wanted, given that Lola Stories is being
      handed to a new owner (see the adoption line below). The CLI has no
      working credential until this happens.
      Reviewed 2026-11-17, still listed as open; status NOT verified in this
      review (missing evidence: a check in auth-brain and Infisical).
      (2026-11-17)
  See: docs/plans/2026-07-30-account-keys-to-service-accounts.md <!-- aos:LUM-811 -->
- [ ] Two-tier GDPR/ePrivacy consent architecture: storage-free tier 1,
      consent-signal-driven tier 2, per-tenant IP hashing, GPC (Global Privacy
      Control) honoring, retention/DPIA (Data Protection Impact Assessment),
      Art. 28 DPA (Data Processing Agreement) (2026-10-23). Needs a Data
      Protection Officer or qualified EU/German data-protection lawyer to
      sign off on the "consent-free" claim before any of this ships as
      marketing copy.
  See: docs/superpowers/plans/2026-06-25-tier1-consent-free-and-consent-mode.md <!-- aos:LUM-812 -->
- [x] Published `@marlinjai/analytics-node` 1.0.1 with the redirect-hardening
      fix on 2026-09-13. Re-verified 2026-10-10: the public npm registry lists
      1.0.1 as latest, and [publishing run 34745977793](https://github.com/marlinjai/analytics-platform/actions/runs/34745977793)
      succeeded for commit `f3cd7a1`. The old "never published" claim was stale. <!-- aos:LUM-813 -->
- [ ] Successor-owned, parked for Marlin: adopt `@marlinjai/analytics-node`
      1.0.1 in Lola Stories after its new owner chooses to resume product work.
      The default-branch lockfile at `d8b238fb` still resolves 1.0.0 despite
      its compatible `^1.0.0` manifest range. This is consumer adoption,
      not an unpublished package. Preserve Lola's required team review and
      its current offboarding-only scope; do not open an unsolicited product
      change for the successor. Reviewed 2026-11-17, still parked; status
      NOT verified in this review (missing evidence: a look at the Lola
      Stories lockfile). (2026-11-17) <!-- aos:LUM-814 -->
- [ ] Refactor analytics-platform off its hand-copied auth seam onto
      `@marlinjai/auth-brain-nextjs@0.1.0`, the same move lumitra-studio's
      PR #82 (its auth-brain-nextjs migration) completed (2026-10-23).
      Multi-step, touches auth wiring, and updates an external registry doc
      in the auth-brain repo (`docs/internal/consuming-apps.md`); too large
      and cross-cutting for a mechanical pass. <!-- aos:LUM-815 -->
- [x] Restrict project keys (ap_live_, public in every page) to event ingestion and public config; today they have admin rights over their project's management API including replays, keys and allowed origins (auth-api.ts projectKeyForbidden). Awaiting Marlin's choice, coordinator inbox 20261215-214058 (recommended: management through service-account keys, update CLI skill template) (2026-12-16) <!-- aos:LUM-1672 -->
- [ ] Settings toggles for replay, heatmaps and scroll are stored and served by /api/projects/{id}/config but the tracker ignores them (only recordCanvas is read): make them server-side kill switches (enableReplay and enableTracking no-op when off) or remove them from Settings (2026-12-15) <!-- aos:LUM-1673 -->
- [x] 2026-12-30: move this app's interface icons to Lucide (lucide-react) at the size and stroke of the icon rule in @marlinjai/suite-theme-core (decided by Marlin 2026-12-30: one icon set across the suite); no hand-drawn icons except the logo (2026-12-31) <!-- aos:LUM-1716 -->
- [ ] test: scripts/__tests__/sdk-reference.test.ts is flaky: TypeDoc sometimes lists the type of fetch with three signatures instead of two; write the option's type out so the page is always the same (2027-01-01) <!-- aos:LUM-1731 -->
