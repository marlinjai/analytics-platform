---
title: Heatmaps and scroll depth
description: Collect clicks and scroll and read them as heatmaps, engagement zones and rage clicks
order: 2
icon: "🔥"
summary: "Heatmaps and scroll depth need enableTracking() after consent. Explains what is collected, how to view the heatmap toolbar on your own page, and the scroll, rage click and engagement views."
type: documentation
tags: [analytics, heatmap, scroll]
projects: [analytics-platform]
---

# Heatmaps and scroll depth

## Collect the data

Clicks and scroll are only collected after `enableTracking()`. `init()` alone does not send them.

```ts
import { init, enableTracking } from '@marlinjai/analytics-tracker';

init({ projectId: 'YOUR_PROJECT_ID', endpoint: 'https://analytics.lumitra.co/api/collect', apiKey: 'ap_live_…' });
enableTracking(); // call after the visitor consents
```

Both are on by default once tracking is enabled. You can switch either off in `init` with `heatmap: false` or `scrollDepth: false`.

What is sent per click: the page position, the pointer type, the clicked element's size and offset, and a stable CSS selector for the element. Only the primary button (left click or tap) counts. The selector prefers `data-testid`, `data-analytics` or `data-id` attributes, then a non-generated `id`, then roles and labels. Add a `data-analytics` attribute to important elements to keep their selectors stable across redesigns.

Scroll depth is the deepest point reached, in percent of the page, sent each time a new maximum is reached.

## Read the results

Open **Heatmap** in the dashboard and pick a project.

- **Heatmap toolbar:** drag the bookmarklet to your bookmarks bar, open a tracked page and click it to see clicks drawn over your live page.
- **Scroll depth:** how far visitors scroll on each page.
- **Rage clicks:** elements clicked three or more times in rapid succession.
- **Engagement zones:** the most clicked elements on a selected page.
- **Page versions:** when a page changes, heatmaps can be shown on archived snapshots of earlier versions.

Data appears after visitors have consented and clicked, so a new project looks empty at first. If it stays empty, check [troubleshooting](/analytics/troubleshooting).
