---
title: Projects and keys
description: The project id, project keys, allowed origins and the request limit
order: 1
icon: "🔑"
summary: "A project belongs to a company and has an id and keys with the prefix ap_live_ or ap_test_. Allowed origins restrict where events may come from; each key may send 100 requests per minute."
type: documentation
tags: [analytics, projects, api-keys, security]
projects: [analytics-platform]
---

# Projects and keys

## Projects

A project is one website or app, with a name and a domain. Projects belong to a company, and access follows your company membership and roles. Team members are managed in your Lumitra accounts portal, linked from **Settings**, under Team. Each project has an id (a UUID, a long unique identifier) that you pass to the tracker as `projectId`.

## Keys

A project key is sent in the `X-API-Key` header. Create and revoke keys in **Settings**, under API Keys. A key is shown once when it is created. Rotating creates a new key with the same label and revokes the old one.

| Prefix | Meaning |
| --- | --- |
| `ap_live_…` | Production key. Events count as `production`, unless the page address is `localhost`, `127.0.0.1` or a `.local` host, which are filed as `development`. |
| `ap_test_…` | Test key. Events are filed as `test`. |

Both are used the same way. The dashboard filters by environment and defaults to `production`.

A project key is meant to sit in your page, so anyone can read it: treat it as public, never as a secret. It can therefore only send events and read the project's public config. Every management request (experiments, flags, funnels, keys, settings, results) answers `403` with a project key; use a company account key from the [command-line tool](/analytics/guides/cli) or sign in to the dashboard. Limit where the project key is accepted with allowed origins (below), and revoke or rotate it in **Settings** if it is abused. A company account key cannot send events.

## Allowed origins

In **Settings**, "Allowed Origins" restricts which sites may send events with this project's key. One entry per line, without a scheme:

- `app.example.com` matches that host.
- `*.example.com` matches any subdomain but not `example.com` itself.
- `localhost:3000` includes the port. Browsers leave the port out for ordinary `https` sites, so write `example.com`, not `example.com:443`.

The server checks the request's `Origin` header, or the `Referer` if there is none. An empty list allows every origin. Events from an origin that is not listed are dropped silently with an empty `204` answer (see [troubleshooting](/analytics/troubleshooting)).

## Request limit

Each key may make 100 requests per minute to the collection endpoint. Over that, the server answers `429` and the tracker does not retry that batch. The tracker sends up to 50 events per request, so normal sites stay far below the limit.

## Remote configuration

`GET /api/projects/{projectId}/config` returns the project's running experiments, enabled flags and SDK settings. It needs no key and is cached for about a minute.
