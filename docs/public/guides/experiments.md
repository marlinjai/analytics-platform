---
title: Experiments
description: Run A/B tests in the browser, in React and on your server, and read the Bayesian result
order: 4
icon: "🧪"
summary: "Create an experiment, read its variant in the browser tracker, in React hooks, in Next.js server components with the middleware, or in a Node backend; add goals, start it and read the result."
type: documentation
tags: [analytics, experiments, ab-testing, react, node]
projects: [analytics-platform]
---

# Experiments

An experiment splits visitors between two to five variants (for example `control` and `new-hero`) and measures a goal for each.

## How assignment works

A visitor's variant is computed from `experimentKey:unitId` with the MurmurHash3 hash function and your variant weights, so the same input always gives the same variant, in the browser and on the server. The unit is the browser session until you call `identify(userId)`. In the browser the variant is then kept for the tab in `sessionStorage` (`ap_exp_<key>`), so an experiment already assigned in a session does not change when you call `identify`. Only running experiments are served.

## 1. Create and start an experiment

In **Experiments**, create one with a key (lowercase letters, digits, hyphens and underscores), a name and weights for the variants. Add at least one **goal** and mark it primary. Goal types are `pageview` (matches the page address, `%` is a wildcard), `custom_event` (an event name) and `click` (a CSS selector). Then start it. You can stop it and declare a winner later.

The result page counts, per variant, the sessions that sent at least one event tagged with that experiment, and the sessions that reached the primary goal. It uses Bayesian statistics (probability that each variant is best, lift against control). A winner is only suggested once every variant has at least 100 sessions (the default, set per experiment) and a variant is best with at least 95% probability. Results use `production` traffic only.

## 2. Use the variant

### Browser

```ts
import { getTracker } from '@marlinjai/analytics-tracker';

const tracker = getTracker();
await tracker?.ready();                         // config loaded (or 3 s timeout)
const variant = tracker?.getVariant('new-hero'); // 'control' | 'new-hero' | null
tracker?.identify('user-123');                   // optional: assign by user, not session
```

Once the tracker knows your experiments, every event it sends carries the experiment and variant, so heatmaps and goals attribute correctly. A custom event for a goal:

```ts
tracker?.track({ type: 'custom', url: location.href, eventName: 'signup_completed', properties: { plan: 'free' } });
```

### React

```bash
npm install @marlinjai/analytics-react @marlinjai/analytics-tracker
```

Call the tracker's `init()` once on the client first; the hooks read the tracker.

```tsx
import { useLumitraVariant, useLumitraTrack, LumitraVariant } from '@marlinjai/analytics-react';

function Hero() {
  const variant = useLumitraVariant('new-hero'); // null until known
  const track = useLumitraTrack();
  return <button onClick={() => track('signup_clicked')}>{variant === 'new-hero' ? 'Start free' : 'Sign up'}</button>;
}

<LumitraVariant experiment="new-hero" variants={{ control: <Old />, 'new-hero': <New /> }} fallback={<Old />} />
```

Also available: `useLumitraReady`, `useLumitraFlag` and `useLumitraIdentify`.

### Next.js server rendering (no flicker)

The middleware decides the variant on the server and stores it in cookies, so the first render already shows the right one.

```ts
// middleware.ts
import { createLumitraMiddleware } from '@marlinjai/analytics-react/middleware';

export const middleware = createLumitraMiddleware({
  projectId: 'YOUR_PROJECT_ID',
  endpoint: 'https://analytics.lumitra.co',
  secret: process.env.LUMITRA_VARIANTS_SECRET!, // required, keep server-side
});
```

```tsx
// a server component
import { getVariant, LumitraVariant } from '@marlinjai/analytics-react/server';

const variant = await getVariant('new-hero');
```

The `/server` helpers read the cookie with the environment variable `LUMITRA_VARIANTS_SECRET`, so use the same secret value in both places. Without it they return no variant and the middleware throws at start-up if `secret` is empty. The middleware sets cookies, listed in [consent and privacy](/analytics/guides/consent-and-privacy).

### Node backend

```bash
npm install @marlinjai/analytics-node
```

```ts
import { init, getVariant, getFlag, track, fetchConfig } from '@marlinjai/analytics-node';

init({ projectId: 'YOUR_PROJECT_ID', apiKey: process.env.ANALYTICS_KEY!, endpoint: 'https://analytics.lumitra.co' });

const variant = await getVariant('new-hero', userId);
const { experiments } = await fetchConfig();
const experimentId = experiments.find((e) => e.key === 'new-hero')?.id;
await track('signup_completed', { unitId: userId, experimentId, variant: variant ?? undefined });
```

`endpoint` here is the base address, not `/api/collect`. The configuration is cached for 60 seconds. `track` posts to `/api/ingest`. The `unitId` you pass is stored with the event, so use an internal id, not an email address. Pass `experimentId` (the experiment's id from the config, not its key) and `variant` so the event counts toward the experiment.

## Preview a variant (QA)

Open any page with `?lumitra_variant=new-hero:control` (several: `a:x,b:y`). With the middleware this is remembered for the browser session; `?lumitra_variant=clear` removes it. Previews are excluded from results.
