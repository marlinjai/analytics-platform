---
title: SDK packages
description: The browser, React, Node and command-line packages of Lumitra Analytics
order: 4
icon: "📦"
summary: "Overview of the four npm packages (tracker, react, node, cli) with install commands and a minimal example for each, plus the shared core package."
type: documentation
tags: [analytics, sdk, npm]
projects: [analytics-platform]
---

# SDK packages

All packages are published on npm under `@marlinjai`. They talk to https://analytics.lumitra.co.

Every export, with its parameters and types, is listed in the [SDK reference](/analytics/sdk/reference), generated from the source of the published packages.

| Package | Where it runs | Use it for |
| --- | --- | --- |
| `@marlinjai/analytics-tracker` | Browser | Pageviews, clicks, scroll, replay, variants and flags |
| `@marlinjai/analytics-react` | React and Next.js | Hooks, a variant component, server helpers, middleware |
| `@marlinjai/analytics-node` | Node.js server | Variants, flags and events from your backend |
| `@marlinjai/analytics-cli` | Terminal | Project and key setup (binary `lumitra`) |
| `@marlinjai/analytics-core` | Anywhere | The deterministic variant and flag assignment the others share |

## Tracker

```bash
npm install @marlinjai/analytics-tracker
```

```ts
import { init, enableTracking, enableReplay, disableReplay, getTracker } from '@marlinjai/analytics-tracker';

init({
  projectId: 'YOUR_PROJECT_ID',                          // required
  endpoint: 'https://analytics.lumitra.co/api/collect',  // required
  apiKey: 'ap_live_…',                                   // required
  heatmap: true,        // click tracking after enableTracking(), default true
  scrollDepth: true,    // default true
  flushInterval: 5000,  // milliseconds, default 5000
  debug: false,         // log to the console, default false
  replayPrivacy: {},    // see Session replay
});
```

`getTracker()` returns the instance (or `null` before `init`) with `track`, `identify`, `getVariant`, `setVariant`, `getFlag`, `ready` and `flush`. `rrweb` is an optional peer dependency used only for replay. Guides: [consent and privacy](/analytics/guides/consent-and-privacy), [heatmaps](/analytics/guides/heatmaps-and-scroll), [replay](/analytics/guides/session-replay).

## React

```bash
npm install @marlinjai/analytics-react @marlinjai/analytics-tracker
```

```tsx
import { useLumitraFlag } from '@marlinjai/analytics-react';

const on = useLumitraFlag('new-checkout'); // the tracker's init() must have run
```

Exports: `useLumitraReady`, `useLumitraVariant`, `useLumitraFlag`, `useLumitraTrack`, `useLumitraIdentify`, `LumitraVariant`. Sub-paths: `/server` (`getVariant`, `getFlag`, an async `LumitraVariant`) and `/middleware` (`createLumitraMiddleware`). `next` and `react` are optional peer dependencies. See [experiments](/analytics/guides/experiments).

## Node

```bash
npm install @marlinjai/analytics-node
```

```ts
import { init, getVariant, track } from '@marlinjai/analytics-node';

init({ projectId: 'YOUR_PROJECT_ID', apiKey: process.env.ANALYTICS_KEY!, endpoint: 'https://analytics.lumitra.co' });
const variant = await getVariant('new-hero', userId);
await track('purchase', { unitId: userId, properties: { value: 20 } });
```

Also: `getFlag(key, unitId)`, `fetchConfig()`. `endpoint` is the base address. Configuration is cached for 60 seconds, set `configTtlMs` to change that.

## Command-line tool

```bash
npx @marlinjai/analytics-cli analytics init
```

See [command-line tool](/analytics/guides/cli).

## Core

```bash
npm install @marlinjai/analytics-core
```

Holds `assign(experiment, unitId)` and `evaluateFlag(flag, unitId)`, which the Node and React packages use. You rarely need it directly.
