# Proposal

## Why

A throwing `data` listener kills the heartbeat chain and crashes the process. `emit` is synchronous; a listener that throws inside the heartbeat tick propagates out of the `setInterval` callback as an uncaught exception, crashing the process and silently killing the heartbeat for healthy clients too. One misbehaving listener must not take down the stream or the process.

## What Changes

- Isolate the heartbeat tick in `#startHeartbeat` (`src/eventsource.js`): wrap the `send()` call in a `try`/`catch` so listener exceptions cannot escape the interval callback.
- Ensure the heartbeat keeps rescheduling regardless of listener outcome — the `setInterval` continues to fire on subsequent ticks.
- Add regression tests with a throwing `data` listener covering: throws on first tick, throws intermittently, and healthy listeners still receive pings.
- Verify `npm run test` and coverage maintain 100% line coverage.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `heartbeat-lifecycle`: Add a requirement that a throwing `data` listener must not crash the process or stop the heartbeat for other listeners, and that the heartbeat must keep rescheduling regardless of listener outcome.

## Impact

- `src/eventsource.js` — `#startHeartbeat` interval callback.
- `test/eventsource.js` — new regression tests.
- No public API, `send()`, `#transmit`, `#flush`, `#serialize`, constants, or type declaration changes.
- No change to heartbeat lifecycle semantics (stop/restart/backpressure) or how write failures are handled (those already stop the heartbeat and emit `close`).

## Non-goals

- No change to the public API, `send()`, `#transmit`, `#flush`, `#serialize`, constants, or type declarations.
- No change to heartbeat lifecycle semantics (stop/restart/backpressure).
- No change to how write failures are handled (those already stop the heartbeat and emit `close`).
