---
title: Troubleshooting
description: Known problems with their cause and fix
order: 5
icon: "🛠️"
summary: "Symptoms and fixes for missing data: 401 and 403 answers, silent 204 drops from allowed origins, 429 rate limits, empty heatmaps, empty replays, ad blockers, missing localhost data and wrong variants."
type: documentation
tags: [analytics, troubleshooting]
projects: [analytics-platform]
---

# Troubleshooting

Start by adding `debug: true` to `init`. The tracker then logs queued events, successful sends and rejected requests (with the status) to the browser console. In the browser's network tab, look at the `POST` to `/api/collect`.

## Nothing shows in the dashboard

| Symptom | Cause | Fix |
| --- | --- | --- |
| The request answers `401` "Missing x-api-key header" | `apiKey` was not passed to `init`. | Add your project key as `apiKey`. A copied snippet from an older guide may lack it. |
| `401` "Invalid or revoked API key" | Wrong or revoked key. | Create a new key in **Settings** and update the site. |
| `403` "Account keys cannot be used for event ingestion" | You used a company account key. | Use a project key starting `ap_live_` or `ap_test_`. |
| `403` "Project keys (ap_live_, ap_test_) can only send events" | You called a management endpoint (experiments, flags, funnels, keys, settings) with a project key. | Use a company account key (`sk_live_`), see the [command-line tool](/analytics/guides/cli). |
| `403` "Event projectId does not match API key project" | `projectId` and key are from different projects. | Use the id and a key of the same project. |
| `204` with an empty answer, nothing stored | The page's origin is not in the project's allowed origins. The server drops the events silently. | Add the host in **Settings**, Allowed Origins (see [projects and keys](/analytics/concepts/projects-and-keys)), or empty the list. |
| `429` "Rate limit exceeded" | More than 100 requests per minute on one key. The tracker does not retry. | Check for a loop of custom events or several trackers on one page, and raise `flushInterval`. |
| Requests blocked or never sent | An ad blocker or privacy extension blocks the request. | Test in a clean browser profile. Load the tracker from your own build (npm) rather than the script tag. |
| Data exists but the Overview is empty | The selector shows `production` and the data came from `localhost` or an `ap_test_` key. | Switch the environment selector. |

## Heatmaps are empty

Clicks and scroll are only collected after `enableTracking()`. If your consent banner never calls it, or visitors have not accepted yet, heatmaps stay empty. Also check that `heatmap` and `scrollDepth` were not set to `false`.

## Replay is empty or sessions are missing

- `enableReplay()` was not called, or the visitor has not consented.
- The `rrweb` package is not installed. Without it `enableReplay()` does nothing and shows no error. Install it next to the tracker.
- Elements with the class `ap-block` or matching `blockSelector` are not recorded, and the inputs are masked by design.

## The wrong or no variant is shown

- `getVariant` returns `null` until `ready()` resolves, and always for experiments that are not running.
- In React, call the tracker's `init()` before using the hooks.
- With the middleware, the `secret` and the `LUMITRA_VARIANTS_SECRET` environment variable must be the same value.
- A variant is kept for the browser tab session. Open a new tab or use `?lumitra_variant=clear` to test again.

## "Analytics access needed"

You are signed in, but your company has no Analytics app enabled. Ask an owner or admin of the company to enable it, then reload.

## The command-line tool says "Not authenticated"

Set `LUMITRA_ACCOUNT_KEY` to a company account key from https://auth.lumitra.co. See the [command-line tool](/analytics/guides/cli).
