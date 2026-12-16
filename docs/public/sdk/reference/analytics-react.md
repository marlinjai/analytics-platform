---
title: "@marlinjai/analytics-react"
description: "Every export of @marlinjai/analytics-react, generated from its source with TypeDoc"
order: 2
type: documentation
tags: [analytics, sdk, reference, generated]
projects: [analytics-platform]
---

# @marlinjai/analytics-react

React hooks and the LumitraVariant component. The hooks read the tracker started with init() from @marlinjai/analytics-tracker.

## Functions

### LumitraVariant()

```ts
function LumitraVariant(__namedParameters): Element;
```

Render different content based on the assigned variant.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `__namedParameters` | `VariantProps` |

#### Returns

`Element`

#### Example

```tsx
<LumitraVariant
  experiment="hero-cta-test"
  variants={{
    control: <Button>Join Waitlist</Button>,
    'green-cta': <Button color="green">Start Free</Button>,
  }}
  fallback={<Button>Join Waitlist</Button>}
/>
```

***

### useLumitraFlag()

```ts
function useLumitraFlag(flagKey): boolean;
```

Evaluate a feature flag. Returns false while loading.

Like [useLumitraVariant](#uselumitravariant), prefers the server decision from the
`lumitra_variants_pub` mirror cookie when the middleware set it, falling back
to the tracker's client evaluation only when the cookie is absent.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `flagKey` | `string` |

#### Returns

`boolean`

***

### useLumitraIdentify()

```ts
function useLumitraIdentify(): (userId) => void;
```

Identify a user for consistent cross-session variant assignment.

#### Returns

(`userId`) => `void`

***

### useLumitraReady()

```ts
function useLumitraReady(): boolean;
```

Hook that waits for the Lumitra tracker to be ready (remote config loaded).
Returns true once the tracker has fetched experiment/flag definitions.

#### Returns

`boolean`

***

### useLumitraTrack()

```ts
function useLumitraTrack(): (eventName, properties?) => void;
```

Track a custom event. Returns a stable callback.

#### Returns

(`eventName`, `properties?`) => `void`

***

### useLumitraVariant()

```ts
function useLumitraVariant(experimentKey): string | null;
```

Get the assigned variant for an experiment.

Prefers the SERVER decision: if the Lumitra middleware set the
`lumitra_variants_pub` mirror cookie, the variant comes from there so the
client uses the same arm the server rendered (no re-decide, no flicker).
Falls back to the tracker's client-side assignment only when the cookie is
absent (no middleware, or first paint before any server decision).

Returns null while loading or if the experiment is not found.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `experimentKey` | `string` |

#### Returns

`string` \| `null`
