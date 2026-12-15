---
title: Funnels and exports
description: Measure drop-off between steps and download your numbers as CSV or JSON
order: 6
icon: "📊"
summary: "Create a funnel of 2 to 10 pageview or custom event steps, read the conversion and drop-off per step, see live visitors and export the overview as a CSV or JSON file."
type: documentation
tags: [analytics, funnels, export]
projects: [analytics-platform]
---

# Funnels and exports

## Funnels

A funnel counts how many sessions get through an ordered list of steps.

1. Open **Funnels** and create a funnel with a name and 2 to 10 steps.
2. Each step is either a **pageview** (the full page address, matched exactly, including any query string) or a **custom event** (an event name you send with `track`, see [experiments](/analytics/guides/experiments)).
3. The funnel shows, per step, the sessions that reached it after completing the earlier steps in order, the conversion relative to the first step and the drop-off from the previous step.

Funnels cover the last 30 days by default and use `production` traffic only. Sessions are formed on the server from the visitor key and gaps in activity, so a funnel works without extra setup.

## Live visitors

The Overview shows how many distinct visitors were active in the last 5 minutes, refreshed every 15 seconds. It counts `production` traffic.

## Exports

On the Overview, use the export button to download the current view for the selected date range, as CSV (several sections in one file) or JSON. It contains top pages, sources, browsers, operating systems, devices and countries, and respects the active filters. The export is a dashboard download and needs you to be signed in.
