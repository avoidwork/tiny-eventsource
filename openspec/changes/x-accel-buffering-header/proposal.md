# Proposal

## Why

The `X-Accel-Buffering: no` response header is not set. Behind nginx or similar reverse proxies, SSE frames buffer until the connection closes unless this header is present, causing "streaming doesn't work in production" reports. This is a one-line fix that prevents a whole class of deployment-compatibility issues.

## What Changes

- Add `res.setHeader("x-accel-buffering", "no")` in `init()` in `src/eventsource.js`, inside the existing `if (res !== void 0)` block alongside the other response headers.
- Add `X_ACCEL_BUFFERING` and `NO` constants to `src/constants.js` (per project convention, no hardcoded literals in `eventsource.js`).
- Add a regression test in `test/eventsource.js` asserting the header is set on the response.

## Capabilities

### New Capabilities
- `reverse-proxy-compat`: Defines that the SSE stream sets the `x-accel-buffering: no` response header so reverse proxies do not buffer streamed frames.

### Modified Capabilities
<!-- None. -->

## Impact

- `src/constants.js` — add `X_ACCEL_BUFFERING` and `NO` constants.
- `src/eventsource.js` — import the new constants and set the header in `init()`.
- `test/eventsource.js` — add a regression test.
- No public API, wire format, or dependency changes.

## Non-goals

- No change to the SSE wire format, heartbeat, transmit, or backpressure behavior.
- No change to the `connection` header logic or its HTTP/2 guard.
- No change to the public API or type declarations.
