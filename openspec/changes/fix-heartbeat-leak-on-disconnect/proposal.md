# Proposal

## Why

Two lifecycle defects compound into a heartbeat leak: (a) the disconnect handler attaches only when `req` is provided, so `init(undefined, res)` leaves the heartbeat running forever after the client vanishes — an unbounded timer/fd/memory leak per instance; (b) the recursive `setTimeout` in `#startHeartbeat` reschedules after `send()` returns, silently undoing a `stop()` called from inside a `data` listener during a heartbeat tick.

## What Changes

- Replace the recursive `setTimeout` heartbeat pattern with a single `setInterval` plus a `#stopped` flag checked at the top of the callback, eliminating the resurrection window.
- Update `stop()` to set the `#stopped` flag so it cannot be resurrected mid-tick.
- Ensure the `res`-only init path (`init(undefined, res)`) correctly removes the transmit listener and stops the heartbeat on `res` close.
- Add regression tests for both defects.

## Non-goals

- No changes to the public API surface (`eventsource()`, `init()`, `send()`, `stop()` signatures unchanged).
- No changes to `#transmit()` or `#serialize()` logic.
- No changes to TypeScript declarations (no public API change).

## Capabilities

### New Capabilities

(none)

### Modified Capabilities

- `stop-heartbeat`: The `stop()` method's contract is extended — it must now guarantee that a `stop()` called synchronously from inside a `data` listener during a heartbeat tick is not undone by the rescheduling logic. The internal mechanism changes from recursive `setTimeout` to `setInterval` + `#stopped` flag.

## Impact

- `src/eventsource.js` — `#startHeartbeat()`, `stop()`, and the `init()` cleanup path
- `test/eventsource.js` — new regression tests
- No dependency changes, no breaking API changes