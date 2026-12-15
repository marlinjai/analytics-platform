---
title: Consent and privacy
description: What the tracker does before consent, what needs consent, and what is stored
order: 1
icon: "🔒"
summary: "A factual description of what runs after init(), what only starts after enableTracking() or enableReplay(), which browser storage and cookies are used and how visitor IP addresses are handled. Not legal advice."
type: documentation
tags: [analytics, privacy, consent, cookies]
projects: [analytics-platform]
---

# Consent and privacy

This page states what the software does. It is not legal advice. What your consent banner must cover depends on your site and your jurisdiction, and that decision is yours as the site owner. The full field list is in [data collected](/analytics/concepts/data-collected).

## Three stages

| Stage | You call | What is collected |
| --- | --- | --- |
| 1. Base | `init()` | A session start event and pageviews (address, referrer, page title, UTM campaign parameters from the address, screen and device information, browser user agent). It also loads your project's flags and experiments. |
| 2. Behaviour | `enableTracking()` | Adds clicks (position, a CSS selector of the clicked element) and scroll depth. Heatmaps need this stage. |
| 3. Replay | `enableReplay()` | Adds session replay recording. Call `disableReplay()` to stop, for example when consent is withdrawn. |

`init()` does not collect clicks or scroll. If you never call `enableTracking()`, heatmaps stay empty. Wire the second and third calls to your consent banner's "accepted" callback.

```ts
import { init, enableTracking, enableReplay, disableReplay } from '@marlinjai/analytics-tracker';

init({ projectId: 'YOUR_PROJECT_ID', endpoint: 'https://analytics.lumitra.co/api/collect', apiKey: 'ap_live_…' });

onConsentGranted(() => { enableTracking(); enableReplay(); });
onConsentRevoked(() => disableReplay());
```

`onConsentGranted` and `onConsentRevoked` stand for your own consent banner's callbacks. There is no `consent` or `replay` option on `init`. There is no function to switch click and scroll tracking off again; they stop when the page is left or the tracker is destroyed with `destroy()`.

## Browser storage and cookies

The tracker itself:

- uses `sessionStorage` (cleared when the tab closes): `ap_session_id`, `ap_last_activity` (a session ends after 30 minutes without activity) and `ap_exp_<experiment key>` (your sticky variant);
- does not use `localStorage`;
- does not set cookies. It reads two cookies if you use the React middleware, and deletes the test override cookie when you ask it to clear an override.

The React middleware (`createLumitraMiddleware`, see [experiments](/analytics/guides/experiments)) is optional and runs on your server. When you use it, it sets:

| Cookie | Lifetime | Readable by scripts |
| --- | --- | --- |
| `lumitra_uid` (random visitor id) | one year | no (`httpOnly`) |
| `lumitra_variants` (signed variant decisions) | one year | no (`httpOnly`) |
| `lumitra_variants_pub` (unsigned copy of the decisions) | one year | yes |
| `lumitra_variant_override` (only for QA preview) | session | yes |

If you use the middleware, your banner should account for these cookies.

## IP addresses and location

The visitor's IP address is not stored. The server combines it with the user agent, the project id and a secret random salt that rotates daily (older salts are discarded after two days) and stores only the resulting hash. The same hash is the visitor key used for visitor counts. Because the salt changes daily, the same person has a different key each day. The country is looked up from the IP address on the server from a local database, and only the country is stored.

## Replay and masking

Replay records the page structure and changes, not a video. See [session replay](/analytics/guides/session-replay) for what is masked by default and how to mask or block more.

## Retention and deletion

Events are deleted automatically 12 months after their timestamp. You can also delete all data of a project in **Settings**, under the danger zone.
