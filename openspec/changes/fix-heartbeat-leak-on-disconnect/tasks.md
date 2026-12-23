# Tasks

## 1. Implementation

- [ ] 1.1 Add a `#stopped` private boolean field to `EventSource` (default `false`), initialized in the constructor.
- [ ] 1.2 Replace the recursive `setTimeout` in `#startHeartbeat()` with a single `setInterval`; the callback checks `#stopped` at the top and returns early if true.
- [ ] 1.3 Update `stop()` to set `#stopped = true`, clear the interval, and null the handle; keep returning `this`.
- [ ] 1.4 Update JSDoc on `#startHeartbeat()` and `stop()` to reflect the new mechanism.

## 2. Tests

- [ ] 2.1 Add regression test: `stop()` called from inside a `data` listener during a heartbeat tick stays stopped (no further pings).
- [ ] 2.2 Add regression test: `init(undefined, res)` + `res` close stops the heartbeat (no further pings after close).
- [ ] 2.3 Ensure all existing tests pass unchanged.

## 3. Verification

- [ ] 3.1 Run `npm run lint` — passing.
- [ ] 3.2 Run `npm test` — all tests passing.
- [ ] 3.3 Run `npm run coverage` — 100% line coverage for `src/` maintained.