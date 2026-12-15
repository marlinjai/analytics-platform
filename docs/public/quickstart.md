---
title: Quickstart
description: Install the tracker on your site and see your first visit in the dashboard in about ten minutes
order: 1
icon: "🚀"
summary: "Create a project and a project key, add the tracker with a script tag or from npm, call enableTracking() after consent, and check that your visit appears in the dashboard."
type: documentation
tags: [analytics, quickstart, tracker]
projects: [analytics-platform]
---

# Quickstart

You will create a project, add the tracker to a page and watch your own visit appear. When the dashboard shows "1 visitor in the last 5 minutes", everything works.

## Prerequisites

- A Lumitra account with the Analytics app enabled for your company (see [how to get access](/analytics)).
- A web page you can edit. A page served from `localhost` works for sending events, but see the note in step 4.

## 1. Create a project and a project key

1. Sign in at https://analytics.lumitra.co and create a project with your site's name and domain.
2. Open **Settings**, choose the project, and create a key under **API Keys** (environment `live`).
3. Copy the key now. It is shown once and starts with `ap_live_`.
4. Copy the project's id (a UUID, the long identifier shown in the project list).

The project id and the key are the two values `init` needs. See [projects and keys](/analytics/concepts/projects-and-keys).

## 2. Add the tracker

Pick one way.

### Option A: script tag

```html
<script type="module">
  import { init, enableTracking } from 'https://analytics.lumitra.co/sdk/tracker.js';

  init({
    projectId: 'YOUR_PROJECT_ID',
    endpoint: 'https://analytics.lumitra.co/api/collect',
    apiKey: 'ap_live_…', // your project key
  });

  // Call this from your consent banner once the visitor agrees to behaviour tracking.
  window.lumitraEnableTracking = enableTracking;
</script>
```

### Option B: npm

```bash
npm install @marlinjai/analytics-tracker
```

```ts
import { init, enableTracking } from '@marlinjai/analytics-tracker';

init({
  projectId: 'YOUR_PROJECT_ID',
  endpoint: 'https://analytics.lumitra.co/api/collect',
  apiKey: process.env.NEXT_PUBLIC_ANALYTICS_API_KEY!,
});

// After the visitor consents to behaviour tracking:
enableTracking();
```

`projectId`, `endpoint` and `apiKey` are all required. The key is sent in the `X-API-Key` header of every request, so it is visible in the browser. That is expected for a project key.

## 3. What runs when

`init()` alone sends the session start and pageviews. Clicks and scroll depth (the data behind heatmaps) are only collected after you call `enableTracking()`. Session replay needs `enableReplay()`. Read [consent and privacy](/analytics/guides/consent-and-privacy) before you decide where to call them.

## 4. Check that it works

1. Open your page in a browser.
2. Open https://analytics.lumitra.co and select the project on **Overview**.
3. Within about 20 seconds (the tracker sends a batch every 5 seconds, and the live counter refreshes every 15 seconds) it shows "1 visitor in the last 5 minutes".

The live counter and the Overview only count the `production` environment by default. Events from `localhost`, `127.0.0.1`, `*.local` hosts and from `ap_test_` keys are filed as `development` or `test`. Use the environment selector at the top of Overview to include them.

To see the requests yourself, pass `debug: true` to `init`. The tracker then logs every queued and flushed event to the browser console.

If nothing shows up, go to [troubleshooting](/analytics/troubleshooting).

## Next steps

- Turn on [heatmaps and scroll depth](/analytics/guides/heatmaps-and-scroll).
- Send your own events and [run an experiment](/analytics/guides/experiments).
- Set [allowed origins](/analytics/concepts/projects-and-keys) so only your site can send events.
