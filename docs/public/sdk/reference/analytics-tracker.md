---
title: "@marlinjai/analytics-tracker"
description: "Every export of @marlinjai/analytics-tracker, generated from its source with TypeDoc"
order: 2
type: documentation
tags: [analytics, sdk, reference, generated]
projects: [analytics-platform]
---

# @marlinjai/analytics-tracker

Browser tracker: init, consent stages (enableTracking, enableReplay), the tracker instance and its experiment and flag helpers.

## Classes

### AnalyticsTracker

#### Constructors

##### Constructor

```ts
new AnalyticsTracker(config): AnalyticsTracker;
```

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `config` | `InternalConfig` |

###### Returns

[`AnalyticsTracker`](#analyticstracker)

#### Accessors

##### isReplayActive

###### Get Signature

```ts
get isReplayActive(): boolean;
```

Whether session replay is currently active.

###### Returns

`boolean`

##### isTrackingEnabled

###### Get Signature

```ts
get isTrackingEnabled(): boolean;
```

Whether behavioral tracking (clicks, scroll) is active.

###### Returns

`boolean`

##### projectId

###### Get Signature

```ts
get projectId(): string;
```

Get the project ID this tracker was initialized with.

###### Returns

`string`

#### Methods

##### cleanupGlobal()

```ts
cleanupGlobal(): void;
```

Remove the window.__lumitra global.

###### Returns

`void`

##### destroy()

```ts
destroy(): void;
```

###### Returns

`void`

##### disableReplay()

```ts
disableReplay(): void;
```

Disable session replay (e.g. user revoked consent).

###### Returns

`void`

##### enableReplay()

```ts
enableReplay(): void;
```

Enable session replay after user consent.
Call this from your cookie consent callback.

###### Returns

`void`

##### enableTracking()

```ts
enableTracking(): void;
```

Enable behavioral tracking (clicks, scroll, heatmaps) after user consent.
Call this from your cookie consent callback.
Safe to call multiple times: it only attaches listeners once.

###### Returns

`void`

##### flush()

```ts
flush(useBeacon?): Promise<void>;
```

Force the event batch to flush now. Used by session replay to drain its
buffered chunks before the page goes away, independent of the batcher's
own pagehide listener (which may have already fired).

###### Parameters

| Parameter | Type | Default value |
| ------ | ------ | ------ |
| `useBeacon?` | `boolean` | `false` |

###### Returns

`Promise`\<`void`\>

##### getFlag()

```ts
getFlag(key): boolean;
```

Evaluate a feature flag. Returns false if not found or disabled.

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `key` | `string` |

###### Returns

`boolean`

##### getVariant()

```ts
getVariant(key): string | null;
```

Get the assigned variant for an experiment, or null if not found.

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `key` | `string` |

###### Returns

`string` \| `null`

##### identify()

```ts
identify(userId): void;
```

Switch from session-based to user-based experiment assignment.

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `userId` | `string` |

###### Returns

`void`

##### ready()

```ts
ready(): Promise<void>;
```

Resolves when remote config has been fetched (or after timeout / error).

###### Returns

`Promise`\<`void`\>

##### setVariant()

```ts
setVariant(key, variant): void;
```

Override the variant for an experiment and notify listeners.

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `key` | `string` |
| `variant` | `string` |

###### Returns

`void`

##### track()

```ts
track(partial): void;
```

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `partial` | `Omit`\<[`TrackerEvent`](#trackerevent), `"projectId"` \| `"sessionId"` \| `"timestamp"`\> |

###### Returns

`void`

***

### ExperimentManager

#### Constructors

##### Constructor

```ts
new ExperimentManager(sessionId): ExperimentManager;
```

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `sessionId` | `string` |

###### Returns

[`ExperimentManager`](#experimentmanager)

#### Methods

##### applyOverride()

```ts
applyOverride(override): void;
```

Apply (or clear) the QA/admin forced-variant override.

For every forced (experimentKey -> variantKey) pair, the variant is shown
immediately by getVariant() and the key is recorded as suppressed for
attribution, so track() emits NO experimentId/variant for that experiment
(the results-pollution gate). Non-overridden experiments are untouched and
attribute normally.

Pass `'clear'` to drop any active override; the next resolve restores the
server decision / client self-assignment. Call BEFORE setDefinitions() (the
tracker does this in its constructor); calling after also works because the
override is re-applied on top of the resolved assignment.

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `override` | `Record`\<`string`, `string`\> \| `"clear"` |

###### Returns

`void`

##### getActiveExperiments()

```ts
getActiveExperiments(): Record<string, string>;
```

Return active experiment assignments for EVENT ATTRIBUTION as
{ experimentId: variantKey }.

RESULTS-POLLUTION GATE: a force-overridden experiment is OMITTED
here even though getVariant() still shows its forced arm. track() tags events
from this map, so a forced experiment contributes no experimentId/variant to
emitted events and therefore never enters heatmap_selectors_by_variant_mv /
experiment_conversions_mv. Non-overridden experiments in the same session
still attribute normally.

###### Returns

`Record`\<`string`, `string`\>

##### getAllAssignments()

```ts
getAllAssignments(): Record<string, string>;
```

Return all assignments as { experimentKey: variantKey }.

###### Returns

`Record`\<`string`, `string`\>

##### getAllFlags()

```ts
getAllFlags(): Record<string, boolean>;
```

Return all flag evaluations as { flagKey: boolean }.

###### Returns

`Record`\<`string`, `boolean`\>

##### getFlag()

```ts
getFlag(key): boolean;
```

Evaluate a feature flag. Returns false if flag not found or disabled.

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `key` | `string` |

###### Returns

`boolean`

##### getVariant()

```ts
getVariant(key): string | null;
```

Get the assigned variant for an experiment, or null if experiment not found.

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `key` | `string` |

###### Returns

`string` \| `null`

##### hydrateFromServer()

```ts
hydrateFromServer(experiments, flags?): void;
```

Seed server-decided assignments (and flag evaluations) from the unsigned
`lumitra_variants_pub` mirror cookie the React middleware sets. These are
AUTHORITATIVE: getVariant returns them immediately, and a later
setDefinitions() from remote config will NOT re-derive them with the
client's own murmur hash. Experiment definitions are still loaded so
getActiveExperiments() can map experiment-key -> id for event tagging.

Call before setDefinitions(). Absent/empty cookie -> no-op (legacy behavior).

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `experiments` | `Record`\<`string`, `string`\> |
| `flags?` | `Record`\<`string`, `boolean`\> |

###### Returns

`void`

##### identify()

```ts
identify(userId): void;
```

Switch from session-based to user-based assignment. Re-resolves all variants.

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `userId` | `string` |

###### Returns

`void`

##### isOverridden()

```ts
isOverridden(key): boolean;
```

Whether an experiment key is currently force-overridden (attribution suppressed).

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `key` | `string` |

###### Returns

`boolean`

##### setDefinitions()

```ts
setDefinitions(experiments, flags): void;
```

Load experiment & flag definitions from remote config.

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `experiments` | [`ExperimentDefinition`](#experimentdefinition)[] |
| `flags` | [`FlagDefinition`](#flagdefinition)[] |

###### Returns

`void`

##### setVariant()

```ts
setVariant(key, variant): void;
```

Override the variant for an experiment. Persists to sessionStorage.

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `key` | `string` |
| `variant` | `string` |

###### Returns

`void`

## Interfaces

### ExperimentDefinition

#### Properties

| Property | Type |
| ------ | ------ |
| <a id="property-id"></a> `id` | `string` |
| <a id="property-key"></a> `key` | `string` |
| <a id="property-variants"></a> `variants` | `ExperimentVariant`[] |

***

### FlagDefinition

#### Properties

| Property | Type |
| ------ | ------ |
| <a id="property-enabled"></a> `enabled` | `boolean` |
| <a id="property-key-1"></a> `key` | `string` |
| <a id="property-rolloutpercentage"></a> `rolloutPercentage` | `number` |
| <a id="property-variants-1"></a> `variants` | `ExperimentVariant`[] \| `null` |

***

### RemoteConfig

#### Properties

| Property | Type |
| ------ | ------ |
| <a id="property-config"></a> `config` | `Record`\<`string`, `unknown`\> |
| <a id="property-experiments"></a> `experiments` | [`ExperimentDefinition`](#experimentdefinition)[] |
| <a id="property-flags"></a> `flags` | [`FlagDefinition`](#flagdefinition)[] |

***

### ReplayPrivacy

#### Properties

| Property | Type | Description |
| ------ | ------ | ------ |
| <a id="property-blockselector"></a> `blockSelector?` | `string` | CSS selector for elements to block entirely from replay. |
| <a id="property-maskallinputs"></a> `maskAllInputs?` | `boolean` | Mask all input field values in replay. Default: true. |
| <a id="property-maskalltext"></a> `maskAllText?` | `boolean` | Mask all text content in replay. Default: false. |
| <a id="property-masktextselector"></a> `maskTextSelector?` | `string` | CSS selector for elements whose text should be masked. |

***

### TrackerConfig

#### Properties

| Property | Type | Description |
| ------ | ------ | ------ |
| <a id="property-apikey"></a> `apiKey` | `string` | API key (ap_live_... or ap_test_...). |
| <a id="property-debug"></a> `debug?` | `boolean` | Debug mode: logs events to the console. Default: false. |
| <a id="property-endpoint"></a> `endpoint` | `string` | Ingestion endpoint URL. |
| <a id="property-flushinterval"></a> `flushInterval?` | `number` | Batch flush interval in ms. Default: 5000. |
| <a id="property-heatmap"></a> `heatmap?` | `boolean` | Enable click heatmap tracking. Default: true. Requires enableTracking(). |
| <a id="property-projectid"></a> `projectId` | `string` | Project ID (UUID). |
| <a id="property-replayprivacy"></a> `replayPrivacy?` | [`ReplayPrivacy`](#replayprivacy) | Privacy options for session replay. |
| <a id="property-scrolldepth"></a> `scrollDepth?` | `boolean` | Enable scroll depth tracking. Default: true. Requires enableTracking(). |

***

### TrackerEvent

#### Properties

| Property | Type |
| ------ | ------ |
| <a id="property-devicetype"></a> `deviceType?` | `string` |
| <a id="property-eventname"></a> `eventName?` | `string` |
| <a id="property-experimentid"></a> `experimentId?` | `string` |
| <a id="property-pagehash"></a> `pageHash?` | `string` |
| <a id="property-projectid-1"></a> `projectId` | `string` |
| <a id="property-properties"></a> `properties?` | `Record`\<`string`, `unknown`\> |
| <a id="property-referrer"></a> `referrer?` | `string` |
| <a id="property-replaychunk"></a> `replayChunk?` | `unknown`[] |
| <a id="property-screenheight"></a> `screenHeight?` | `number` |
| <a id="property-screenwidth"></a> `screenWidth?` | `number` |
| <a id="property-scrolldepth-1"></a> `scrollDepth?` | `number` |
| <a id="property-selector"></a> `selector?` | `string` |
| <a id="property-sessionid"></a> `sessionId` | `string` |
| <a id="property-timestamp"></a> `timestamp` | `number` |
| <a id="property-title"></a> `title?` | `string` |
| <a id="property-type"></a> `type` | `string` |
| <a id="property-url"></a> `url` | `string` |
| <a id="property-useragent"></a> `userAgent?` | `string` |
| <a id="property-variant"></a> `variant?` | `string` |
| <a id="property-x"></a> `x?` | `number` |
| <a id="property-y"></a> `y?` | `number` |

## Functions

### destroy()

```ts
function destroy(): void;
```

Destroy the tracker and clean up listeners.

#### Returns

`void`

***

### disableReplay()

```ts
function disableReplay(): void;
```

Disable replay on the current tracker instance (call if user revokes consent).

#### Returns

`void`

***

### enableReplay()

```ts
function enableReplay(): void;
```

Enable replay on the current tracker instance (call after cookie consent).

#### Returns

`void`

***

### enableTracking()

```ts
function enableTracking(): void;
```

Enable behavioral tracking (clicks, scroll, heatmaps) after user consent.
Safe to call multiple times: it only attaches listeners once.

#### Returns

`void`

***

### getTracker()

```ts
function getTracker(): AnalyticsTracker | null;
```

Get the current tracker instance, or null if not initialized.

#### Returns

[`AnalyticsTracker`](#analyticstracker) \| `null`

***

### init()

```ts
function init(config): AnalyticsTracker;
```

Initialize the analytics tracker. Creates a singleton.

Tracks: pageviews, sessions, visitors (aggregate). No consent required.
Loads: feature flags + A/B experiment assignments (technically necessary).

Does NOT track clicks, scroll, or replay; call enableTracking() after consent.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `config` | [`TrackerConfig`](#trackerconfig) |

#### Returns

[`AnalyticsTracker`](#analyticstracker)

## References

### AnalyticsConfig

Renames and re-exports [TrackerConfig](#trackerconfig)
