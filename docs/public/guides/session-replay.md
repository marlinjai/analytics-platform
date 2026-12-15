---
title: Session replay
description: Record sessions, control what is masked and watch them in the dashboard
order: 3
icon: "🎥"
summary: "Install rrweb, call enableReplay() after consent, configure replayPrivacy, and use the ap-block class to keep elements out of recordings. Replay records everything consented, with no sampling."
type: documentation
tags: [analytics, replay, privacy]
projects: [analytics-platform]
---

# Session replay

Replay re-creates what a visitor saw from recorded page changes. It records the page structure and events, not a video.

## Turn it on

Replay uses the open-source `rrweb` library, which is an optional peer dependency. Install it next to the tracker and call `enableReplay()` after consent:

```bash
npm install @marlinjai/analytics-tracker rrweb
```

```ts
import { init, enableReplay, disableReplay } from '@marlinjai/analytics-tracker';

init({ projectId: 'YOUR_PROJECT_ID', endpoint: 'https://analytics.lumitra.co/api/collect', apiKey: 'ap_live_…' });
enableReplay();    // after consent
// disableReplay(); // when consent is withdrawn
```

If `rrweb` is not installed, `enableReplay()` does nothing and shows no error. There is no sampling: every session where you call `enableReplay()` is recorded. This guide covers the npm install. Replay from the script-tag install is not documented here.

Recording is sent in chunks every 10 seconds, when a chunk reaches 512 KB, and when the page is hidden or closed, so short visits are kept.

## What is masked

Defaults:

- All text typed into input fields is masked.
- Password, email and phone inputs are always masked.
- Page text outside inputs is **not** masked by default.
- Images are recorded by address, not copied.
- Elements with the class `ap-block` are blocked and not recorded.

Change this with `replayPrivacy`:

```ts
init({
  projectId: 'YOUR_PROJECT_ID',
  endpoint: 'https://analytics.lumitra.co/api/collect',
  apiKey: 'ap_live_…',
  replayPrivacy: {
    maskAllInputs: true,                 // default true
    maskAllText: true,                   // default false
    blockSelector: '.checkout, [data-private]', // not recorded at all
    maskTextSelector: '.account-name',   // text masked
  },
});
```

```html
<div class="ap-block">Never recorded</div>
```

## Canvas and WebGL

In **Settings**, "Canvas / WebGL recording" has three modes. Auto (default) records canvases only on pages that have one. On always records them, with larger payloads. Off never does.

## Watch a session

Open **Replay**, choose a session and press play. Periods without activity are skipped during playback.
