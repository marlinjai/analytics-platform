---
title: Command-line tool
description: Set up a project, a key and the environment variables from your terminal
order: 7
icon: "⌨️"
summary: "Run lumitra analytics init to find or create a project, create a project key and write the NEXT_PUBLIC_ANALYTICS variables to .env.local. Needs a company account key set in LUMITRA_ACCOUNT_KEY."
type: documentation
tags: [analytics, cli]
projects: [analytics-platform]
---

# Command-line tool

`@marlinjai/analytics-cli` provides the `lumitra` command.

## Authenticate

There is no browser login. Create a company account key in your Lumitra accounts portal (https://auth.lumitra.co) and export it:

```bash
export LUMITRA_ACCOUNT_KEY=YOUR_ACCOUNT_KEY
```

The key belongs to one company and reaches all of its Analytics projects. Set `LUMITRA_ENDPOINT` only if you use a different server. Credentials cached in `~/.lumitra/credentials.json` by an earlier version are still used. Remove them with `lumitra logout`.

## Set up a project

Run this in your project's folder:

```bash
npx @marlinjai/analytics-cli analytics init
```

It detects your framework (Next.js, Vite, Nuxt, React or plain JavaScript), looks for a project with your domain (taken from a `SITE_URL`, `BASE_URL`, `APP_URL` or `DOMAIN` entry in your `.env` files, otherwise from the package name) and creates one if needed. It creates a project key and writes three variables to `.env.local`:

```
NEXT_PUBLIC_ANALYTICS_PROJECT_ID=…
NEXT_PUBLIC_ANALYTICS_API_KEY=…
NEXT_PUBLIC_ANALYTICS_ENDPOINT=https://analytics.lumitra.co/api/collect
```

Existing different values are never overwritten. Then it prints the packages to install.

## Options

| Command | What it does |
| --- | --- |
| `lumitra analytics init --skill` | Only install the Claude Code skill file |
| `lumitra analytics init --project-scope` | Put the skill file in the project instead of your home folder |
| `lumitra analytics init --infisical-env=prod` | Write the variables to Infisical, when the project has an `.infisical.json` file |
| `lumitra analytics init --infisical-path=/landing` | Choose the Infisical folder |
| `lumitra logout` | Remove cached credentials |
| `lumitra --help` | Show help |

By default `init` also installs a Claude Code skill file `lumitra.md` into `~/.claude/skills`. It lets that assistant manage experiments and flags through the API. Use `--project-scope` to keep it inside the project. Running `init` again replaces an outdated skill file and keeps the previous copy as `lumitra.md.bak`. There is no flag to skip it; if you do not want the file, create the project and key in the dashboard instead of running `init`.
