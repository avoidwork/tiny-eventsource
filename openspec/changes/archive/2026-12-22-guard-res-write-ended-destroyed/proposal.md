# Proposal

## Why

`#transmit()` (`src/eventsource.js`) writes to the response unconditionally. If the response has ended, `res.write()` throws `ERR_STREAM_WRITE_AFTER_END` synchronously through `emit`; if the socket is destroyed, `write()` emits an unhandled `'error'` event. Either path becomes an uncaught exception — reachable on a timer via the heartbeat, making it a remote DoS vector.

## What Changes

- Guard `#transmit()` with a `res.writableEnded`/`res.destroyed` check before writing
- Wrap the writes in `try`/`catch`; on failure, stop the heartbeat and emit `close`
- Attach `res` `'close'` cleanup in `init()` alongside the existing `req` handler
- No breaking changes to the public API

## Capabilities

### New Capabilities
- `transmit-write-guard`: writes to ended or destroyed responses are no-ops or handled failures; the stream shuts down cleanly instead of crashing the process

### Modified Capabilities
<!-- None -->

## Impact

- `src/eventsource.js` — `#transmit()` guarded; `init()` wires `res` close cleanup
- `test/eventsource.js` — regression tests for write-after-end and destroyed-response paths

## Non-goals

- Backpressure handling on `res.write` return values (tracked separately, issue 403)
- Heartbeat rescheduling lifecycle (tracked separately, issue 400)
- HTTP/2 forbidden-header guard (tracked separately, issue 408)