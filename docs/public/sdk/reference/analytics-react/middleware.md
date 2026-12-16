---
title: "@marlinjai/analytics-react/middleware"
description: "Every export of @marlinjai/analytics-react/middleware, generated from its source with TypeDoc"
order: 2
type: documentation
tags: [analytics, sdk, reference, generated]
projects: [analytics-platform]
---

# @marlinjai/analytics-react/middleware

Next.js middleware that assigns variants on the server and stores them in signed cookies.

## Interfaces

### LumitraMiddlewareOptions

#### Properties

| Property | Type | Description |
| ------ | ------ | ------ |
| <a id="property-configttlms"></a> `configTtlMs?` | `number` | Remote-config in-process cache TTL in ms. Default 60000. |
| <a id="property-endpoint"></a> `endpoint` | `string` | Base URL of the analytics dashboard, e.g. https://analytics.example.com (no trailing slash needed). |
| <a id="property-fetch"></a> `fetch?` | \{ (`input`, `init?`): `Promise`\<`Response`\>; (`input`, `init?`): `Promise`\<`Response`\>; \} | Override the fetch implementation (tests). Defaults to global fetch. |
| <a id="property-projectid"></a> `projectId` | `string` | Project UUID whose experiments drive assignment. |
| <a id="property-secret"></a> `secret` | `string` | HMAC secret for signing the variant cookie. Required. Keep this server-side only; it is what the `/server` helpers verify with. A missing secret is a hard error at factory time (an unsigned cookie would be forgeable). |

## Functions

### createLumitraMiddleware()

```ts
function createLumitraMiddleware(options): (request) => Promise<NextResponse<unknown>>;
```

Factory: returns an async middleware handler bound to one project. Holds a
tiny in-process config cache (per worker instance) so the cookie write on the
hot path does not hit the network every request.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `options` | [`LumitraMiddlewareOptions`](#lumitramiddlewareoptions) |

#### Returns

(`request`) => `Promise`\<`NextResponse`\<`unknown`\>\>
