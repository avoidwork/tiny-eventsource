# Proposal

## Why

The implementation never emits a `retry:` field. The SSE specification supports a `retry:` field that sets the client's reconnection delay in milliseconds. Without it, clients use their default reconnection delay, which may not match the server's desired backoff.

## What Changes

- Add a `retry` option to the `EventSource` config (default: not emitted).
- Emit a `retry: <ms>` field in `#transmit` when the option is set.
- Add regression tests for the retry field.

## Capabilities

### New Capabilities
- `retry-field`: Owns how the SSE `retry:` field is produced, so a server can control the client's reconnection delay in milliseconds.

### Modified Capabilities
<!-- None -->

## Impact

- `src/constants.js` — add a `retry:` field template constant.
- `src/eventsource.js` — add a `retry` config option and emit the field in `#transmit`.
- `test/eventsource.js` — add regression tests.

## Non-goals

- No change to the heartbeat, backpressure, or `send()` behavior.
- No change to the `id:` or `event:` field emission.
