# Proposal

## Why

`JSON.stringify` in `#transmit()` (`src/eventsource.js`) can throw — circular references, `BigInt` values, and objects whose `toJSON()` throws all raise `TypeError`. Because `#transmit` runs inside a synchronous `emit()` chain (including from the heartbeat timer), the exception becomes an uncaught exception that crashes the Node process. A single malformed payload is a remote DoS.

## What Changes

- Wrap the serialization step in `#transmit()` in `try`/`catch`
- On serialization failure, fall back to `String(data)` so the frame is still transmitted and no exception escapes `emit`
- No breaking changes to the public API

## Capabilities

### New Capabilities
- `transmit-error-resilience`: message serialization failures never propagate as uncaught exceptions; a well-formed frame is always transmitted

### Modified Capabilities
<!-- None -->

## Impact

- `src/eventsource.js` — `#transmit()` serialization guarded
- `test/eventsource.js` — regression tests for circular, BigInt, and throwing-`toJSON` payloads

## Non-goals

- Caller-supplied custom serializers (YAGNI — tracked as a possible future enhancement)
- Write-after-end guards (tracked separately, issue 399)
- Heartbeat lifecycle fixes (tracked separately, issue 400)