---
title: Data collected
description: Every field the tracker and server store, what the browser keeps, and how long data is retained
order: 2
icon: "🗂️"
summary: "The complete list of event fields stored for a pageview, click, scroll, custom and replay event, what is added by the server, the browser storage the tracker uses and the 12 month retention."
type: documentation
tags: [analytics, data, privacy, retention]
projects: [analytics-platform]
---

# Data collected

All events go into one table. Which events exist depends on what you enable, see [consent and privacy](/analytics/guides/consent-and-privacy).

## Event types

| Type | Sent when |
| --- | --- |
| `session_start` | A new browser session begins (after 30 minutes without activity, a new one starts). |
| `pageview` | On `init()` and on every history navigation. |
| `click`, `scroll` | After `enableTracking()`. |
| `custom` | When you call `track`. |
| `replay_chunk` | After `enableReplay()`. |

## Fields sent by the browser

| Field | Meaning |
| --- | --- |
| `projectId`, `sessionId`, `timestamp`, `type` | Which project, the random per-tab session id, time in milliseconds, event type. |
| `url`, `referrer`, `title` | Page address, previous page, page title. |
| `x`, `y`, `selector` | Click position on the page and a CSS selector for the element (up to 256 characters). |
| `scrollDepth` | Deepest scroll position in percent. |
| `eventName`, `properties` | Your custom events. On pageviews `properties` holds UTM campaign parameters when present. On clicks it holds the offset inside the element and the element size. |
| `screenWidth`, `screenHeight`, `deviceType`, `userAgent` | Screen size, mobile, tablet or desktop, and the browser's user agent string. |
| `inputType` | Pointer type of a click (mouse, touch, pen). |
| `experimentId`, `variant` | The experiment the visitor is in, if any. |
| `pageHash` | A short code identifying the version of the page layout. |
| `replayChunk` | Recorded page structure and changes. |

## Fields added by the server

| Field | Meaning |
| --- | --- |
| `ip_hash` | A hash of the IP address, user agent, project id and a daily secret salt. The IP address itself is not stored. |
| `country` | Country from the IP address (local lookup, empty if unknown). |
| `browser`, `os`, `device_model` | Derived from the user agent. |
| `environment` | `production`, `development` or `test`. |
| `event_id`, `received_at` | Event id and arrival time. |

Events sent by your server with the [Node package](/analytics/sdk) carry the `unitId` you pass, as session id and in `properties`. Their `ip_hash` and country come from your server, not from a visitor.

## Browser storage

`sessionStorage` keys `ap_session_id`, `ap_last_activity` and `ap_exp_<experiment key>`. No `localStorage`. The tracker sets no cookies. Cookies set by the optional React middleware are listed in [consent and privacy](/analytics/guides/consent-and-privacy).

## Retention and deletion

Events (including replay data) are deleted automatically 12 months after their timestamp. **Settings**, under Danger Zone, deletes all events, heatmap data and recordings of a project at once. This cannot be undone.
