# Tasks

## 1. Implementation

- [x] 1.1 Add a `res.writableEnded`/`res.destroyed` liveness check at the top of `#transmit()` (`src/eventsource.js`)
- [x] 1.2 Wrap the writes in `#transmit()` in `try`/`catch`; on failure call `stop()` and emit `close`
- [x] 1.3 Attach a `'close'` handler to `res` in `init()` that removes the transmit listener, stops the heartbeat, and emits `close`

## 2. Tests

- [x] 2.1 Add regression test: send after `res.end()` does not throw and writes nothing
- [x] 2.2 Add regression test: send to a response whose `write` throws stops the heartbeat and emits `close`
- [x] 2.3 Add regression test: `res` close event triggers cleanup (listener removed, heartbeat stopped)
- [x] 2.4 Verify 100% line coverage is maintained (`npm test`)

## 3. Verification

- [x] 3.1 `npm run lint` passes
- [x] 3.2 `npm run build` succeeds
- [x] 3.3 No breaking changes to the public API (factory function, EventSource methods, options)