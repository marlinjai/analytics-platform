---
title: Lumitra Analytics
layout: overview
description: "Hosted analytics for your website: pageviews, click heatmaps, session replay, A/B experiments and feature flags"
order: 0
icon: "📈"
summary: Lumitra Analytics is a hosted service at analytics.lumitra.co. You add a small script to your website and see which pages visitors open, where they click, how far they scroll and, when you turn it on, a replay of their session. The same service runs A/B experiments and feature flags, so you can test a change and measure the result in one place.
audience: Teams who run their own website or web app and want product analytics without building the pipeline themselves.
features:
  - title: Pageviews and visitors
    description: Top pages, traffic sources, browsers, devices, countries and a live count of visitors from the last 5 minutes.
    href: ./quickstart.md
  - title: Heatmaps and scroll depth
    description: Where visitors click, which elements get the most clicks, repeated frustrated clicks (rage clicks) and how far people scroll.
    href: ./guides/heatmaps-and-scroll.md
  - title: Session replay
    description: Watch a recorded session, with inputs masked by default.
    href: ./guides/session-replay.md
  - title: Experiments
    description: Split visitors between variants in the browser, in React or on your server, and read the result.
    href: ./guides/experiments.md
  - title: Feature flags
    description: Switch features on for a share of visitors.
    href: ./guides/feature-flags.md
  - title: Funnels and exports
    description: Measure drop-off between steps and download your numbers.
    href: ./guides/funnels-and-exports.md
access: |-
  Open [analytics.lumitra.co](https://analytics.lumitra.co) and sign in with your Lumitra account. If the page says "Analytics access needed", an owner or admin of your company must enable the Analytics app for the company. Then reload.

  Create a project (a name and your site's domain) and create a project key in Settings. The next step is the quickstart, which takes about ten minutes.
quickstart: ./quickstart.md
reference: module:analytics/api
anchors:
  features: what-you-can-do
type: documentation
tags: [analytics, overview]
projects: [analytics-platform]
---

## Where to go next

- [Quickstart](./quickstart.md): install the tracker and see your first visit.
- [Guides](./guides/index.md): task-based how-tos, including [consent and privacy](./guides/consent-and-privacy.md).
- [Concepts](./concepts/index.md): [projects and keys](./concepts/projects-and-keys.md) and [exactly what data is collected](./concepts/data-collected.md).
- [SDK packages](./sdk/index.md): the browser, React, Node and command-line packages.
- [HTTP API (application programming interface) reference](module:analytics/api): every public endpoint (sending events, project config, management with a company service-account key), with a downloadable OpenAPI file.
- [Troubleshooting](./troubleshooting.md) and the [changelog](./changelog.md).
