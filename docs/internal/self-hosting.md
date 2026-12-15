---
title: Self-hosting
description: How the dashboard image is built and run, and what it needs from Lumitra's infrastructure
order: 5
type: documentation
tags: [analytics, operations, internal]
projects: [analytics-platform]
summary: "Internal. How the analytics dashboard container is built and started, which services it needs (Postgres, ClickHouse, Lumitra accounts, Infisical) and how to run a local development stack. Not offered publicly."
---

# Self-hosting

> Internal. Self-hosting is not offered publicly (decided 2026-12-15); the public docs cover the hosted service at https://analytics.lumitra.co.

This page describes what running the dashboard takes, so engineers can run or rebuild it. It was corrected against the code on 2026-12-15 and replaces an earlier public guide that described a stack (NextAuth, GitHub sign-in, password reset by email) that no longer exists.

## What the dashboard needs

| Dependency | Why |
| --- | --- |
| PostgreSQL 16 | Projects, keys, experiments, flags, funnels, settings, the daily salt. |
| ClickHouse 24 | The `events` table and its materialized views. |
| An auth-brain instance (Lumitra accounts) | All sign-in, company membership and the Analytics app grant. The dashboard verifies the `lumitra_session` cookie and service-account keys against it. There is no local user table or password login. |
| Lumitra's Infisical | The container's start script fetches its environment from Infisical. |
| GeoIP database | Country lookup, fetched into the image at build time (`packages/dashboard/scripts/fetch-geoip.sh`). Without it, country stays empty. |

## Startup and secrets

`packages/dashboard/entrypoint.sh` logs in to Infisical with a machine identity (`INFISICAL_CLIENT_ID`, `INFISICAL_CLIENT_SECRET`), then runs `node packages/dashboard/server.js` under `infisical run` for the production environment of the analytics project. The project id and domain are written in that script. So the image does not start without Lumitra's Infisical credentials, and it is not usable outside Lumitra's infrastructure as shipped. To run it elsewhere you would replace the entrypoint with your own way of setting the variables below.

Variables read by the dashboard code (`packages/dashboard/src`). `lib/email.ts` still reads `RESEND_API_KEY` but nothing imports it any more.

| Variable | Use |
| --- | --- |
| `DATABASE_URL` | Postgres connection. Required. |
| `CLICKHOUSE_URL`, `CLICKHOUSE_USER`, `CLICKHOUSE_PASSWORD` | ClickHouse connection. |
| `AUTH_BRAIN_URL`, `NEXT_PUBLIC_AUTH_BRAIN_URL` | The Lumitra accounts instance. Default `https://auth.lumitra.co`. |
| `NEXTAUTH_SECRET` | Used only to sign the heatmap toolbar token. |
| `GEOIP_DB_PATH` | Path of the country database. |

Stale files: `.env.example` and the `NEXTAUTH_URL` entry in `docker-compose.yml` still describe the retired NextAuth setup and the `dashboard` service in `docker-compose.yml` cannot start without the Infisical credentials above.

## Migrations

Postgres and ClickHouse migrations (`packages/shared/src/migrations`) run on every start through the Next.js instrumentation hook. `./scripts/migrate.sh` runs them by hand for local work.

## Local development

```bash
./scripts/setup.sh          # starts Postgres and ClickHouse and runs the migrations
pnpm install
pnpm dev:local              # dashboard only, with your own environment
```

`pnpm dev` wraps the dashboard in an Infisical session. Signing in locally needs an auth-brain instance, because the dashboard has no local login. Tests: `pnpm test`.

## Data retention

The `events` table has a 12 month TTL (`packages/shared/src/clickhouse-ddl.ts`, migration `001-clickhouse.sql`). Change both and re-run the DDL to alter it.

## Backups

```bash
docker compose exec postgres pg_dump -U analytics analytics > backup.sql
docker compose exec clickhouse clickhouse-client --query "SELECT * FROM analytics.events FORMAT Native" > events_backup.bin
```

These commands target the development compose services.
