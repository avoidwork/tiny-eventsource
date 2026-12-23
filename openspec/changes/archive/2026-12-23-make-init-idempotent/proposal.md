# Proposal

## Why

`EventSource.init(req, res)` is not idempotent. Each call adds a new `DATA` transmit listener, a new `req`/`res` close handler, and — when a heartbeat is configured — a second independent heartbeat chain. The README's Express example calls `streams.get(id).init(req, res)` on every request for a cached per-user instance, so every reconnect stacks another transmit listener: each `send()` then writes the frame N times to whatever `res` was last captured, and the close handler only removes the last `fn`. This is a correctness bug and a slow memory leak.

## What Changes

- Make `EventSource.init()` idempotent: repeated calls on the same instance MUST NOT accumulate duplicate `DATA` transmit listeners, duplicate `req`/`res` close handlers, or duplicate heartbeat chains.
- Track the active transmit listener and active close handlers as private instance state, removing them before re-attaching on a subsequent `init()` call.
- Preserve the monotonic message-id counter across re-inits.
- Add regression tests for repeated `init()` (with and without `req`, and after close).
- No public API change: `init(req, res)` signature and return value (`this`) are unchanged.

## Capabilities

### New Capabilities
- `init-idempotency`: Defines the behavior that `EventSource.init()` may be called multiple times on a single instance without accumulating duplicate listeners, close handlers, or heartbeat chains.

### Modified Capabilities
<!-- No existing capability's requirements change; this is a new behavior. -->

## Impact

- `src/eventsource.js` — the `EventSource` class `init()` method and private state.
- `src/constants.js` — any new sentinel constants if required.
- `test/eventsource.js` — new regression tests.
- No change to the public API surface, SSE framing, or the factory function.

## Non-goals

- Not changing the SSE framing/transmit behavior.
- Not changing the public API surface or the factory function.
- Not changing `send()`/`stop()` semantics.
- Not choosing the once-per-instance contract (which would require updating the README example); idempotent re-init preserves the existing README Express pattern.
