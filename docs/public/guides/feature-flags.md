---
title: Feature flags
description: Roll out a feature to a share of visitors and read the flag in the browser, React or Node
order: 5
icon: "🚩"
summary: "Create a flag with a rollout percentage, then evaluate it with the tracker, the React hook or the Node SDK. The rollout uses the same deterministic hash as experiments."
type: documentation
tags: [analytics, feature-flags]
projects: [analytics-platform]
---

# Feature flags

A flag is on or off for each visitor. You set it to enabled and choose a rollout percentage (0 to 100). A visitor is in the rollout when the hash of `flagKey:unitId` falls inside the percentage, so the same visitor gets the same answer every time. The unit is the session until you call `identify(userId)`.

## Create a flag

Open **Feature Flags**, create a flag with a key (lowercase letters, digits, hyphens and underscores) and a name, set the percentage and turn it on. A flag that is not enabled, or does not exist, evaluates to `false`. Changes can take a few minutes to reach visitors because the configuration is cached.

## Read a flag

```ts
// Browser
import { getTracker } from '@marlinjai/analytics-tracker';
await getTracker()?.ready();
const on = getTracker()?.getFlag('new-checkout') ?? false;
```

```tsx
// React (call the tracker's init() first)
import { useLumitraFlag } from '@marlinjai/analytics-react';
const on = useLumitraFlag('new-checkout');
```

```tsx
// Next.js server component (needs the middleware, see Experiments)
import { getFlag } from '@marlinjai/analytics-react/server';
const on = await getFlag('new-checkout');
```

```ts
// Node
import { init, getFlag } from '@marlinjai/analytics-node';
init({ projectId: 'YOUR_PROJECT_ID', apiKey: process.env.ANALYTICS_KEY!, endpoint: 'https://analytics.lumitra.co' });
const on = await getFlag('new-checkout', userId);
```

The browser and server give the same answer for the same unit. The project's flag list is public to anyone with your project id, so do not put secrets in flag keys or names.
