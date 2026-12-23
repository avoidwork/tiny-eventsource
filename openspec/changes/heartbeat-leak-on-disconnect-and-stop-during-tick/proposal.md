# Proposal

## Why

Two lifecycle defects in `tiny-eventsource` compound into a heartbeat leak. The disconnect/close handler in `init()` is attached only to `req`, so `init(undefined, res)` leaves the heartbeat running forever after the client vanishes — the `data` transmit listener is never removed, so pings keep being written to a dead socket indefinitely (an unbounded timer/memory/fd leak per instance). Separately, the recursive `setTimeout` in `#startHeartbeat` reschedules *after* `send()` returns, so a `data` listener that calls `this.stop()` synchronously during a heartbeat tick has its `stop()` silently undone by the immediately-armed new timeout.

## What Changes

- Attach the disconnect/close cleanup handler to `res`'s `'close'` event as well as `req`'s in `init()`, so response-only usage (`init(undefined, res)`) tears down the transmit listener and heartbeat on client disconnect.
- Replace the recursive `setTimeout` in `#startHeartbeat` with a single `setInterval` plus a private `#stopped` flag checked at the top of the callback.
- Have `stop()` set the `#stopped` flag so it cannot be resurrected mid-tick; `init()` resets the flag so re-init restarts the heartbeat.
- Add regression tests for both defects.

## Capabilities

### New Capabilities
- `heartbeat-lifecycle`: Owns the heartbeat start/stop lifecycle, including cleanup on client disconnect and the guarantee that `stop()` cannot be resurrected during a heartbeat tick.

### Modified Capabilities
- `stop-heartbeat`: The `stop()` method's guarantee is strengthened — it must remain effective even when invoked synchronously from within a heartbeat tick, and it must leave no active timer behind.

## Impact

- `src/eventsource.js` — `init()`, `#startHeartbeat()`, `stop()`, and the private `#heartbeatTimeout`/`#stopped` fields.
- `test/eventsource.js` — regression tests for disconnect cleanup and mid-tick `stop()`.
- No public API, options, SSE frame format, build pipeline, or type declaration changes.
