# Proposal

## Why

The `#transmit` method coerces the message id to an integer (`Number.isInteger(arg.id) ? arg.id : id`) and always emits an `id:` field. Per the SSE specification, the `id` field is an opaque string. A caller-supplied id (including non-integer or string ids) is silently discarded and replaced with the auto-increment counter, breaking `Last-Event-ID` reconnection semantics for non-integer ids.

## What Changes

- Honor a caller-supplied `id` in `send(data, event, id)` verbatim, falling back to the auto-increment counter only when id is `undefined`.
- Strip CR/LF from the id before interpolation to prevent field injection.
- No breaking changes to the public API.

## Capabilities

### New Capabilities
- `message-id`: Owns how the SSE `id:` field is produced — honoring a caller-supplied id verbatim and falling back to a monotonic auto-increment counter when none is supplied.

### Modified Capabilities

## Impact

- `src/eventsource.js` — `#transmit` id handling.
- `test/eventsource.js` — regression tests for string/non-integer ids and the fallback path.
- No dependency or public API changes.
