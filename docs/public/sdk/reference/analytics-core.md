---
title: "@marlinjai/analytics-core"
description: "Every export of @marlinjai/analytics-core, generated from its source with TypeDoc"
order: 2
type: documentation
tags: [analytics, sdk, reference, generated]
projects: [analytics-platform]
---

# @marlinjai/analytics-core

Deterministic experiment assignment and flag evaluation shared by the tracker and the server SDKs.

## Interfaces

### DecodedAssignments

The full server decision carried by the variant cookies: experiment variant
assignments plus boolean flag evaluations, in two non-colliding namespaces.

#### Properties

| Property | Type | Description |
| ------ | ------ | ------ |
| <a id="property-experiments"></a> `experiments` | [`VariantAssignments`](#variantassignments) | experiment key -> assigned variant key |
| <a id="property-flags"></a> `flags` | [`FlagAssignments`](#flagassignments) | flag key -> evaluated boolean (every flag the server saw, incl. false) |

***

### DecodeVariantsOptions

Options for [decodeVariants](#decodevariants).

#### Properties

| Property | Type | Description |
| ------ | ------ | ------ |
| <a id="property-epoch"></a> `epoch?` | `string` \| `number` | If provided, the decoded epoch must match exactly or decode returns null. Omit to accept any epoch (signature-only verification). |
| <a id="property-secret"></a> `secret` | `string` | HMAC secret. A missing/empty secret fails closed (decode returns null). |

***

### EncodeVariantsOptions

Options for [encodeVariants](#encodevariants).

#### Properties

| Property | Type | Description |
| ------ | ------ | ------ |
| <a id="property-epoch-1"></a> `epoch` | `string` \| `number` | Opaque config epoch baked into the signature. Bumping the epoch (e.g. when the remote config changes) invalidates older cookies on the next compare, so stale assignments don't linger. Any string or number. |
| <a id="property-secret-1"></a> `secret` | `string` | HMAC secret. Must be a non-empty string. |

## Type Aliases

### FlagAssignments

```ts
type FlagAssignments = Record<string, boolean>;
```

A map of flag key -> evaluated boolean. Carries the false ones too.

***

### VariantAssignments

```ts
type VariantAssignments = Record<string, string>;
```

A map of experiment key -> assigned variant key.

***

### VariantOverride

```ts
type VariantOverride = VariantAssignments;
```

A map of experiment key -> forced variant key. Identical shape to [VariantAssignments](#variantassignments).

## Variables

### LUMITRA\_UID\_COOKIE

```ts
const LUMITRA_UID_COOKIE: "lumitra_uid" = 'lumitra_uid';
```

Name of the sticky per-visitor unit-id cookie used as the assignment key.

***

### LUMITRA\_VARIANT\_CLEAR

```ts
const LUMITRA_VARIANT_CLEAR: "clear" = 'clear';
```

The sentinel query value that clears the override entirely.
`?lumitra_variant=clear` removes the override cookie and restores normal
deterministic assignment.

***

### LUMITRA\_VARIANT\_OVERRIDE\_COOKIE

```ts
const LUMITRA_VARIANT_OVERRIDE_COOKIE: "lumitra_variant_override" = 'lumitra_variant_override';
```

Name of the non-signed, client-readable forced-variant override cookie.

***

### LUMITRA\_VARIANT\_QUERY\_PARAM

```ts
const LUMITRA_VARIANT_QUERY_PARAM: "lumitra_variant" = 'lumitra_variant';
```

Name of the querystring parameter that sets/clears the override.

***

### LUMITRA\_VARIANTS\_COOKIE

```ts
const LUMITRA_VARIANTS_COOKIE: "lumitra_variants" = 'lumitra_variants';
```

Name of the signed, server-authoritative variant cookie.

***

### LUMITRA\_VARIANTS\_PUBLIC\_COOKIE

```ts
const LUMITRA_VARIANTS_PUBLIC_COOKIE: "lumitra_variants_pub" = 'lumitra_variants_pub';
```

Name of the non-signed, client-readable mirror cookie. Carries
base64url(JSON(assignments)) only, no signature, no epoch. The client reads
this to honor the server decision without holding the secret. It is NEVER
trusted server-side (the server re-verifies LUMITRA_VARIANTS_COOKIE).

## Functions

### assign()

```ts
function assign(experiment, unitId): string | null;
```

Deterministically assign a unit to an experiment variant.

This is the canonical assignment primitive: it is a byte-for-byte port of the
browser tracker's assignVariant (packages/tracker/src/experiment.ts), so a
server assignment computed here equals the tracker's assignment for the same
(experimentKey, unitId). The two MUST never diverge.

Algorithm: murmurhash3(`${key}:${unitId}`) -> bucket in [0, 10000) (0.01%
granularity) -> first variant whose cumulative weight (weight * 100) covers
the bucket.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `experiment` | [`ExperimentDefinition`](/analytics/sdk/reference/analytics-node#experimentdefinition) |
| `unitId` | `string` |

#### Returns

`string` \| `null`

the chosen variant key, or null when the experiment is not
  assignable (no variants, or a non-running status).

***

### assignAll()

```ts
function assignAll(experiments, unitId): VariantAssignments;
```

Assign a unit to a variant for every experiment, using the canonical
deterministic [assign](#assign). Experiments that are not assignable (no
variants, non-running status) are omitted from the result.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `experiments` | [`ExperimentDefinition`](/analytics/sdk/reference/analytics-node#experimentdefinition)[] |
| `unitId` | `string` |

#### Returns

[`VariantAssignments`](#variantassignments)

***

### assignAllFlags()

```ts
function assignAllFlags(flags, unitId): FlagAssignments;
```

Evaluate every feature flag for a unit using the canonical deterministic
[evaluateFlag](#evaluateflag). Unlike [assignAll](#assignall), this keeps EVERY flag the
server saw, including the ones that resolved to false, so a consumer can
distinguish "the server decided this flag is off" (present, false) from "the
server never saw this flag" (absent). That distinction is what lets the client
fall back to the tracker for unknown flags instead of forcing them off.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `flags` | [`FlagDefinition`](/analytics/sdk/reference/analytics-node#flagdefinition)[] |
| `unitId` | `string` |

#### Returns

[`FlagAssignments`](#flagassignments)

***

### decodeOverride()

```ts
function decodeOverride(cookieValue): VariantAssignments | null;
```

Decode the `lumitra_variant_override` cookie value back into the override map.
Returns null when the cookie is missing, malformed, or the payload shape is
wrong, in which case the caller behaves as if there is no override (normal
deterministic assignment). Fails closed in every failure mode.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `cookieValue` | `string` \| `null` \| `undefined` |

#### Returns

[`VariantAssignments`](#variantassignments) \| `null`

***

### decodeVariants()

```ts
function decodeVariants(cookieValue, options): Promise<DecodedAssignments | null>;
```

Verify + decode a signed `lumitra_variants` cookie value. Returns the decoded
experiment + flag maps, or null if the cookie is missing, tampered, malformed,
the epoch mismatches (when an epoch is supplied), or the secret is
missing/empty. Fails closed in every failure mode.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `cookieValue` | `string` \| `null` \| `undefined` |
| `options` | [`DecodeVariantsOptions`](#decodevariantsoptions) |

#### Returns

`Promise`\<[`DecodedAssignments`](#decodedassignments) \| `null`\>

***

### decodeVariantsPublic()

```ts
function decodeVariantsPublic(cookieValue): DecodedAssignments | null;
```

Decode the non-signed public mirror cookie value. Returns the decoded
experiment + flag maps or null if missing/malformed. Used by the client
(which has no secret); MUST NOT be used as a server-side authority.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `cookieValue` | `string` \| `null` \| `undefined` |

#### Returns

[`DecodedAssignments`](#decodedassignments) \| `null`

***

### encodeOverride()

```ts
function encodeOverride(override): string;
```

Encode a forced-variant override into the `lumitra_variant_override` cookie
value: base64url(JSON.stringify({ o: override })). Non-signed by design, see
the module docblock for why forging it is harmless.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `override` | [`VariantOverride`](#variantoverride) |

#### Returns

`string`

***

### encodeVariants()

```ts
function encodeVariants(
   experiments, 
   flags, 
   options
): Promise<string>;
```

Encode + sign experiment + flag assignments into the `lumitra_variants`
cookie value. Throws on a missing/empty secret (a silent unsigned cookie would
be a security hole, so this fails loud at the producer).

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `experiments` | [`VariantAssignments`](#variantassignments) |
| `flags` | [`FlagAssignments`](#flagassignments) |
| `options` | [`EncodeVariantsOptions`](#encodevariantsoptions) |

#### Returns

`Promise`\<`string`\>

***

### encodeVariantsPublic()

```ts
function encodeVariantsPublic(experiments, flags): string;
```

Encode the non-signed public mirror cookie value (`lumitra_variants_pub`):
base64url(JSON({ v: experiments, f: flags })). No secret, no signature, no
epoch, the client reads this to honor the server decision. Never trusted
server-side.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `experiments` | [`VariantAssignments`](#variantassignments) |
| `flags` | [`FlagAssignments`](#flagassignments) |

#### Returns

`string`

***

### evaluateFlag()

```ts
function evaluateFlag(flag, unitId): boolean;
```

Deterministically evaluate a boolean feature flag for a unit.

Byte-for-byte port of the browser tracker's getFlag rollout check: a disabled
or missing flag is false; a flag with rolloutPercentage < 100 is gated by the
same murmurhash3 bucket so client and server agree on who is in the rollout.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `flag` | [`FlagDefinition`](/analytics/sdk/reference/analytics-node#flagdefinition) |
| `unitId` | `string` |

#### Returns

`boolean`

***

### murmurhash3()

```ts
function murmurhash3(key, seed?): number;
```

MurmurHash3 (32-bit): fast, deterministic, non-cryptographic hash.
Used for experiment variant assignment and feature flag rollout bucketing.

This is a byte-for-byte port of the browser tracker's hash
(packages/tracker/src/hash.ts). It MUST stay identical so a server-side
assignment computed here equals the tracker's assignment for the same
(experimentKey, unitId). Do not "improve" it.

#### Parameters

| Parameter | Type | Default value |
| ------ | ------ | ------ |
| `key` | `string` | `undefined` |
| `seed?` | `number` | `0` |

#### Returns

`number`

***

### parseOverrideQuery()

```ts
function parseOverrideQuery(input): VariantAssignments | "clear" | null;
```

Parse the `?lumitra_variant=` query input(s) into a forced-variant override.

Accepts a single string (`"a:x,b:y"`) or an array of strings (one per repeated
`?lumitra_variant=` occurrence). Each entry is comma-split, then each piece is
`experimentKey:variantKey`. Whitespace around keys is trimmed; empty / malformed
pieces (no colon, empty key, empty variant) are skipped rather than throwing,
so a typo in one pair never breaks the others.

Returns:
  - `'clear'`  when ANY input is the clear sentinel (`?lumitra_variant=clear`),
    so the caller deletes the override cookie.
  - a [VariantOverride](#variantoverride) map when at least one valid pair was parsed.
  - `null` when there is no usable input (absent, empty, or all-malformed),
    so the caller leaves any existing override cookie untouched.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `input` | `string` \| `string`[] \| `null` \| `undefined` |

#### Returns

[`VariantAssignments`](#variantassignments) \| `"clear"` \| `null`

## References

### ExperimentDefinition

Re-exports [ExperimentDefinition](/analytics/sdk/reference/analytics-node#experimentdefinition)

***

### ExperimentVariant

Re-exports [ExperimentVariant](/analytics/sdk/reference/analytics-node#experimentvariant)

***

### FlagDefinition

Re-exports [FlagDefinition](/analytics/sdk/reference/analytics-node#flagdefinition)

***

### RemoteConfig

Re-exports [RemoteConfig](/analytics/sdk/reference/analytics-node#remoteconfig)
