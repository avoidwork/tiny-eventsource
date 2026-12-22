# Proposal

## Why

Two lifecycle defects compound into a heartbeat leak. (a) The disconnect handler attaches only to `req`, so `init(undefined, res)` leaves the heartbeat running forever after the client vanishes — an unbounded timer, memory, and fd leak per instance. (b) The recursive `setTimeout` reschedules *after* `send()` returns, so `stop()` called synchronously from a `data` listener during a heartbeat tick is silently undone — the next tick is armed immediately.

## What Changes

- Attach disconnect cleanup to `res`'s `'close'` event as well as `req`'s (the `res` close wiring landed in issue 399; this change ensures the heartbeat cannot outlive the stream)
- Replace the recursive `setTimeout` heartbeat with a single `setInterval` plus a `#stopped` flag checked at the top of the callback
- `stop()` sets the flag so it cannot be resurrected mid-tick
- No breaking changes to the public API

## Capabilities

### New Capabilities
- `heartbeat-lifecycle`: the heartbeat cannot outlive the stream, and `stop()` is final — once stopped, no further ticks are scheduled

### Modified Capabilities
- `stop-heartbeat`: requirements strengthened — `stop()` must be final even when invoked from within a heartbeat tick

## Impact

- `src/eventsource.js` — `#startHeartbeat()` reworked to `setInterval` + `#stopped` flag; `stop()` sets the flag
- `test/eventsource.js` — regression tests for stop-during-tick and no-timer-leak-after-stop

## Non-goals

- Backpressure handling (tracked separately, issue 403)
- `init()` idempotency (tracked separately, issue 402)
- Throwing-listener isolation in the tick (tracked separately, issue 411)