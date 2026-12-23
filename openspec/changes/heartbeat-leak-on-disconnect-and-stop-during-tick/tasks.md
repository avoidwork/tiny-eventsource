# Tasks

## 1. Heartbeat lifecycle fix

- [ ] 1.1 In `src/eventsource.js`, ensure the `res` `close` handler is attached in `init()` so response-only usage (`init(undefined, res)`) removes the `data` transmit listener, calls `stop()`, and emits `close` on disconnect. Verify with the existing `res close event triggers cleanup` test and the new disconnect regression test.
- [ ] 1.2 Add a private `#stopped` flag field to the `EventSource` class, initialized to `false` in the constructor.
- [ ] 1.3 Replace the recursive `setTimeout` in `#startHeartbeat()` with a single `setInterval` stored in `#heartbeatTimeout`, whose callback checks `#stopped` at the top and clears the interval if set. Verify the heartbeat still fires pings.
- [ ] 1.4 Update `stop()` to set `#stopped = true` and clear the interval, so a `stop()` called synchronously from within a `data` listener during a tick cannot be resurrected. Verify the mid-tick stop regression test passes.
- [ ] 1.5 Update `init()` to reset `#stopped = false` before starting the heartbeat so re-init restarts it. Verify the re-init heartbeat test passes.

## 2. Regression tests

- [ ] 2.1 Add a regression test that `init(undefined, res)` followed by a `res` close stops the heartbeat (no pings after disconnect) and removes the transmit listener. Verify the test passes.
- [ ] 2.2 Add a regression test that `stop()` called synchronously from a `data` listener during a heartbeat tick stays stopped (no further pings). Verify the test passes.

## 3. Verification

- [ ] 3.1 Run `npm run test` and confirm lint and all tests pass.
- [ ] 3.2 Run `npm run coverage` and confirm 100% line coverage is maintained.
