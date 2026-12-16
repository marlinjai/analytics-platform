---
title: "@marlinjai/analytics-react/server"
description: "Every export of @marlinjai/analytics-react/server, generated from its source with TypeDoc"
order: 2
type: documentation
tags: [analytics, sdk, reference, generated]
projects: [analytics-platform]
---

# @marlinjai/analytics-react/server

Server helpers for React Server Components: read the variant and flag decisions the middleware made.

## Functions

### getFlag()

```ts
function getFlag(flagKey): Promise<boolean>;
```

Evaluate a boolean feature flag from the server-decided cookie.

The signed cookie carries a dedicated flag map produced by the middleware's
`assignAllFlags` over the project's running flags (canonical `evaluateFlag`,
so the rollout bucketing matches the tracker). Every flag the server saw is
stored explicitly, including the false ones, so this returns the server's
boolean directly. A flag the server never saw (absent from the map) and a
missing/tampered cookie both resolve to false here, a Server Component has no
client tracker to fall back to, so an unknown flag is off by definition.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `flagKey` | `string` |

#### Returns

`Promise`\<`boolean`\>

***

### getVariant()

```ts
function getVariant(experimentKey): Promise<string | null>;
```

Get the server-decided variant for an experiment, or null when no cookie /
no decision / tampered. Use this in a Server Component to branch on the
assigned arm before the HTML is sent.

A QA/admin forced override (`?lumitra_variant=experimentKey:variantKey`, sticky
via the `lumitra_variant_override` cookie) takes precedence and returns the
forced arm. Non-overridden experiments resolve to their real signed-cookie
assignment. The override is display-only; it never enters experiment results.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `experimentKey` | `string` |

#### Returns

`Promise`\<`string` \| `null`\>

***

### LumitraVariant()

```ts
function LumitraVariant(__namedParameters): Promise<ReactElement<unknown, string | JSXElementConstructor<any>>>;
```

Server Component that renders the server-decided variant with zero flicker.
Because it awaits the signed cookie, the correct arm is in the initial HTML,
there is no client-side decision and no swap on hydration.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `__namedParameters` | `ServerVariantProps` |

#### Returns

`Promise`\<`ReactElement`\<`unknown`, `string` \| `JSXElementConstructor`\<`any`\>\>\>

#### Example

```tsx
import { LumitraVariant } from '@marlinjai/analytics-react/server';

export default function Page() {
  return (
    <LumitraVariant
      experiment="hero-cta-test"
      variants={{
        control: <CtaButton>Join Waitlist</CtaButton>,
        'green-cta': <CtaButton color="green">Start Free</CtaButton>,
      }}
      fallback={<CtaButton>Join Waitlist</CtaButton>}
    />
  );
}
```
