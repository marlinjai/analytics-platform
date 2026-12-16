---
title: "@marlinjai/analytics-node"
description: "Every export of @marlinjai/analytics-node, generated from its source with TypeDoc"
order: 2
type: documentation
tags: [analytics, sdk, reference, generated]
projects: [analytics-platform]
---

# @marlinjai/analytics-node

Node server SDK: server-side experiment assignment, feature flags and event ingest.

## Classes

### AnalyticsNode

Server SDK for Lumitra experiments. Assignment is computed locally with the
shared, deterministic @marlinjai/analytics-core primitive, so a server
decision equals the browser tracker's for the same (experimentKey, unitId).
No browser APIs, no sessionStorage.

#### Constructors

##### Constructor

```ts
new AnalyticsNode(config): AnalyticsNode;
```

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `config` | [`AnalyticsNodeConfig`](#analyticsnodeconfig) |

###### Returns

[`AnalyticsNode`](#analyticsnode)

#### Methods

##### clearConfigCache()

```ts
clearConfigCache(): void;
```

Force the next fetchConfig() to hit the network.

###### Returns

`void`

##### fetchConfig()

```ts
fetchConfig(projectId?): Promise<RemoteConfig>;
```

Fetch the project's remote config, cached in-process for the TTL.
Defaults to the SDK's own projectId; only that project's config is cached.

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `projectId?` | `string` |

###### Returns

`Promise`\<[`RemoteConfig`](#remoteconfig)\>

##### getFlag()

```ts
getFlag(key, unitId): Promise<boolean>;
```

Evaluate a boolean feature flag for the unit.

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `key` | `string` |
| `unitId` | `string` |

###### Returns

`Promise`\<`boolean`\>

##### getVariant()

```ts
getVariant(experimentKey, unitId): Promise<string | null>;
```

Assign the unit to a variant for the given experiment key, or null if unknown/not running.

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `experimentKey` | `string` |
| `unitId` | `string` |

###### Returns

`Promise`\<`string` \| `null`\>

##### track()

```ts
track(eventName, options): Promise<void>;
```

Emit a server event carrying experiment_id + variant to the server-ingest path.

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `eventName` | `string` |
| `options` | [`TrackOptions`](#trackoptions) |

###### Returns

`Promise`\<`void`\>

## Interfaces

### AnalyticsNodeConfig

#### Properties

| Property | Type | Description |
| ------ | ------ | ------ |
| <a id="property-apikey"></a> `apiKey` | `string` | Project API key (ap_live_... or ap_test_...). |
| <a id="property-configttlms"></a> `configTtlMs?` | `number` | Remote-config in-process cache TTL in ms. Default 60000. |
| <a id="property-endpoint"></a> `endpoint` | `string` | Base URL of the analytics dashboard, e.g. https://analytics.example.com (no trailing slash needed). |
| <a id="property-fetch"></a> `fetch?` | \{ (`input`, `init?`): `Promise`\<`Response`\>; (`input`, `init?`): `Promise`\<`Response`\>; \} | Override the fetch implementation (tests / custom HTTP agents). Defaults to global fetch. |
| <a id="property-projectid"></a> `projectId` | `string` | Project UUID. |

***

### ExperimentDefinition

An experiment definition as delivered by remote config.

#### Properties

| Property | Type | Description |
| ------ | ------ | ------ |
| <a id="property-id"></a> `id` | `string` | - |
| <a id="property-key"></a> `key` | `string` | - |
| <a id="property-status"></a> `status?` | `"draft"` \| `"running"` \| `"paused"` \| `"completed"` | Lifecycle status. Remote config only ships running experiments, so this is optional: when absent the experiment is treated as assignable. |
| <a id="property-variants"></a> `variants` | [`ExperimentVariant`](#experimentvariant)[] | - |

***

### ExperimentVariant

A single arm of an experiment (or a multi-variant flag).

#### Properties

| Property | Type | Description |
| ------ | ------ | ------ |
| <a id="property-description"></a> `description?` | `string` | - |
| <a id="property-key-1"></a> `key` | `string` | - |
| <a id="property-weight"></a> `weight` | `number` | Allocation weight as a percentage (0..100). Weights across arms sum to 100. |

***

### FlagDefinition

A feature flag definition as delivered by remote config.

#### Properties

| Property | Type | Description |
| ------ | ------ | ------ |
| <a id="property-enabled"></a> `enabled` | `boolean` | - |
| <a id="property-key-2"></a> `key` | `string` | - |
| <a id="property-rolloutpercentage"></a> `rolloutPercentage` | `number` | Percentage of units (0..100) the flag is rolled out to. |
| <a id="property-variants-1"></a> `variants?` | [`ExperimentVariant`](#experimentvariant)[] \| `null` | - |

***

### RemoteConfig

The full payload returned by GET /api/projects/{id}/config.

#### Properties

| Property | Type |
| ------ | ------ |
| <a id="property-config"></a> `config` | `Record`\<`string`, `unknown`\> |
| <a id="property-experiments"></a> `experiments` | [`ExperimentDefinition`](#experimentdefinition)[] |
| <a id="property-flags"></a> `flags` | [`FlagDefinition`](#flagdefinition)[] |

***

### TrackOptions

#### Properties

| Property | Type | Description |
| ------ | ------ | ------ |
| <a id="property-experimentid"></a> `experimentId?` | `string` | Experiment UUID to attribute this event to. |
| <a id="property-properties"></a> `properties?` | `Record`\<`string`, `unknown`\> | Arbitrary event properties. |
| <a id="property-timestamp"></a> `timestamp?` | `number` | Event timestamp (Unix ms). Defaults to now. |
| <a id="property-unitid"></a> `unitId` | `string` | Stable identifier the variant was keyed on (familyId/userId), supplied by the caller. |
| <a id="property-variant"></a> `variant?` | `string` | Variant key the unit was assigned to. |

## Functions

### fetchConfig()

```ts
function fetchConfig(projectId?): Promise<RemoteConfig>;
```

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `projectId?` | `string` |

#### Returns

`Promise`\<[`RemoteConfig`](#remoteconfig)\>

***

### getClient()

```ts
function getClient(): AnalyticsNode;
```

Get the initialized singleton, or throw if init() has not been called.

#### Returns

[`AnalyticsNode`](#analyticsnode)

***

### getFlag()

```ts
function getFlag(key, unitId): Promise<boolean>;
```

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `key` | `string` |
| `unitId` | `string` |

#### Returns

`Promise`\<`boolean`\>

***

### getVariant()

```ts
function getVariant(experimentKey, unitId): Promise<string | null>;
```

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `experimentKey` | `string` |
| `unitId` | `string` |

#### Returns

`Promise`\<`string` \| `null`\>

***

### init()

```ts
function init(config): AnalyticsNode;
```

Initialize the singleton server client.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `config` | [`AnalyticsNodeConfig`](#analyticsnodeconfig) |

#### Returns

[`AnalyticsNode`](#analyticsnode)

***

### track()

```ts
function track(eventName, options): Promise<void>;
```

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `eventName` | `string` |
| `options` | [`TrackOptions`](#trackoptions) |

#### Returns

`Promise`\<`void`\>
