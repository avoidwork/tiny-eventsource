# Proposal

## Why

`init()` is not idempotent: each call attaches a new `data` transmit listener, new `req`/`res` close handlers, and — when `heartbeat.ms > 0` — a second independent heartbeat chain. The README's Express example caches one EventSource per user and calls `init(req, res)` on every request, so each reconnect stacks another listener: every `send()` writes the frame N times, and the close handler only removes the last listener. This is a correctness bug and a slow memory leak, aggravated by `setMaxListeners(0)` silencing the warning.

## What Changes

- `init()` removes the previously attached transmit listener and `req`/`res` close handlers before attaching new ones, making repeated `init()` calls safe (re-binding, not stacking).
- `#startHeartbeat()` clears any existing timer before starting a new one, so repeated `init()` never stacks heartbeat timers.
- Regression tests for repeated `init()`: one frame per `send()`, one heartbeat timer, old-response close does not detach the new listener.
- No public API changes; all new state is private.

## Capabilities

### New Capabilities
- `init-idempotency`: Repeated `init()` calls on one instance re-bind the stream to the latest request/response without accumulating listeners, close handlers, or heartbeat timers.

### Modified Capabilities
<!-- None — no existing spec's requirements change. -->

## Impact

- `src/eventsource.js` — `init()`, `#startHeartbeat()`, new private fields for handler references.
- `test/eventsource.js` — new regression tests.
- No dependency, build, or type-declaration changes (public API unchanged).

## Non-goals

- Changing the public API surface or adding options.
- Backpressure handling (tracked separately in issue #403).
- README changes — the fix makes the documented cached-instance pattern safe as-is.