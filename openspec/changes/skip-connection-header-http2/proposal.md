# Proposal

## Why

`init()` sets the `connection: keep-alive` header unconditionally. On an HTTP/2 `ServerResponse` this is a forbidden header and `setHeader` throws `ERR_HTTP2_INVALID_HEADER_VALUE`, breaking `init()` entirely for HTTP/2 servers.

## What Changes

- Guard the `connection` header in `init()` so it is only set for HTTP/1.x responses (`res.httpVersionMajor < 2`).
- HTTP/2 responses skip the header, avoiding the forbidden-header throw.
- Add regression tests for both HTTP/2 (header skipped) and HTTP/1.x (header set).
- No public API change.

## Capabilities

### New Capabilities
- `http-version-compat`: Defines how the SSE stream sets response headers across HTTP protocol versions, specifically that the `connection` header is only set for HTTP/1.x and skipped for HTTP/2.

### Modified Capabilities
<!-- No existing capability's requirements change; this is a new behavior. -->

## Impact

- `src/eventsource.js` — the `init()` header-setting block.
- `src/constants.js` — add an `INT_2` constant.
- `test/eventsource.js` — regression tests for HTTP/2 and HTTP/1.x header behavior.
- No new dependencies.

## Non-goals

- No change to the public API, options, or factory signature.
- No change to the SSE wire format, heartbeat, or transmit behavior.
- No change to the `content-type` or `cache-control` headers.
