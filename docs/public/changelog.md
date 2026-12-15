---
title: Changelog
description: Release notes for the Lumitra Analytics packages and dashboard, newest first
order: 6
icon: "📝"
summary: "User-facing changes to the tracker, React, Node and command-line packages and to the dashboard, newest first, for the last twelve months."
type: changelog
tags: [analytics, changelog, releases]
projects: [analytics-platform]
---

# Changelog

Newest first. Package versions are those on npm.

## November 2026

- **Tracker 1.4.1, React 1.0.1, Core 1.0.1:** maintenance releases with no change in behaviour.
- **Dashboard:** a Feedback button on every signed-in page lets you send a message, optionally with a screenshot. Visitor data such as replays and heatmaps is blacked out in the screenshot.

## June 2026

- **Tracker 1.4.0, session replay:** a "Canvas / WebGL recording" setting (auto, on, off) in **Settings**. Auto records canvases only on pages that have one.
- **Tracker 1.4.0, fix:** images from other websites no longer appear blank in replays.
- **Server-side experiments:** new packages `@marlinjai/analytics-core` and `@marlinjai/analytics-node`. Your backend can read variants and flags and send events, and gets the same variant as the browser for the same unit. A new `POST /api/ingest` endpoint accepts these events with a project key.
- **React, middleware and server helpers:** variants decided on the server so the first render is correct. QA preview with `?lumitra_variant=`.

## May 2026

- **Tracker 1.3.1, fix:** replay sessions shorter than about ten seconds were lost. They are now saved when the page is hidden or closed.

## April 2026

- **Command-line tool:** the command is `lumitra analytics init`, and `--infisical-path` writes to a folder of an Infisical secret store.
- **Dashboard 0.7.0:** schema updates now run automatically at start-up.

## March 2026

- **0.6.0:** A/B experiments with goals and Bayesian results, feature flags with percentage rollout, per-variant heatmaps, the React package and the command-line tool. Consent-aware replay with `enableReplay()` and `disableReplay()`, and privacy defaults that mask inputs.
- **0.5.0:** country breakdown, data export (CSV and JSON), dashboard filters shareable by link.
- **0.4.0:** live visitor counter and an auto-refresh toggle.
- **0.3.0:** the tracker is published as `@marlinjai/analytics-tracker`, UTM campaign parameters, traffic sources and browser, system and device breakdowns, API key rotation.
