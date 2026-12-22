# Tasks

## 1. Implementation

- [ ] 1.1 Add a `#stopped` private flag to the EventSource class (`src/eventsource.js`)
- [ ] 1.2 Replace the recursive `setTimeout` in `#startHeartbeat()` with a single `setInterval`, checking `#stopped` at the top of the callback
- [ ] 1.3 Have `stop()` clear the interval and set `#stopped` so it cannot be resurrected mid-tick
- [ ] 1.4 Ensure disconnect cleanup (req close and res close) stops the heartbeat via `stop()`

## 2. Tests

- [ ] 2.1 Add regression test: `stop()` called from a `data` listener during a heartbeat tick stays stopped (no further pings)
- [ ] 2.2 Add regression test: no timer remains active after `stop()` (process exits cleanly / no pending timers)
- [ ] 2.3 Verify 100% line coverage is maintained (`npm test`)

## 3. Verification

- [ ] 3.1 `npm run lint` passes
- [ ] 3.2 `npm run build` succeeds
- [ ] 3.3 No breaking changes to the public API (factory function, EventSource methods, options)