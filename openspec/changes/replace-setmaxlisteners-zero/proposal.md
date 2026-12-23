# Proposal

## Why

`EventSource` calls `setMaxListeners(0)`, which disables Node's `MaxListenersExceededWarning` — the only built-in signal for listener accumulation. This both enables unbounded listener growth and silences the alarm that would surface it, hiding a slow resource-exhaustion failure mode.

## What Changes

- Replace `setMaxListeners(0)` with a finite cap (`MAX_LISTENERS = 20`) in the `EventSource` constructor.
- Restore Node's `MaxListenersExceededWarning` so listener accumulation is observable.
- Add regression tests verifying the warning fires when the cap is exceeded and does not fire for normal single-listener usage.
- No public API change; the factory, `EventSource` methods, and options are unchanged.

## Capabilities

### New Capabilities
- `listener-capacity`: Defines the finite cap on the number of listeners an `EventSource` instance will accept before Node emits a `MaxListenersExceededWarning`, restoring leak observability.

### Modified Capabilities
<!-- No existing capability's requirements change; this is a new behavior. -->

## Impact

- `src/eventsource.js` — the `EventSource` constructor's `setMaxListeners` call.
- `src/constants.js` — add a `MAX_LISTENERS` constant.
- `test/eventsource.js` — regression tests for the warning behavior.
- No new dependencies.

## Non-goals

- No change to the public API, options, or factory signature.
- No change to the SSE wire format, headers, or heartbeat/transmit behavior.
- No change to the idempotent `init()` behavior or backpressure policy.
