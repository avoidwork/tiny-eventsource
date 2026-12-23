# Tasks

## 1. Backpressure constants

- [ ] 1.1 Add a `BACKPRESSURE_QUEUE_MAX` constant to `src/constants.js` for the bounded pending-frame queue capacity and verify it is exported and referenced by the implementation

## 2. Backpressure state and transmit logic

- [ ] 2.1 Add private backpressure state to the `EventSource` class (pending queue, backpressured flag, drain listener reference) and verify the class still constructs and `npm run lint` passes
- [ ] 2.2 Update `#transmit` to capture the `res.write()` return value, pause the heartbeat and queue the frame on `false`, and terminate (stop + emit `close`) on queue overflow; verify the backpressure unit tests pass
- [ ] 2.3 Add a `drain` handler that flushes the queued frames and resumes the heartbeat, attached in `init()` and removed on close/termination; verify the drain unit test passes

## 3. Regression tests

- [ ] 3.1 Add regression tests to `test/eventsource.js` covering: write returning `false` pauses heartbeat and queues; bounded queue does not grow unboundedly; queue overflow terminates the stream; `drain` resumes transmission and heartbeat; and slow/stalled-client scenarios; verify `npm run test` passes with 100% line coverage

## 4. Verification

- [ ] 4.1 Run `npm run test` and `npm run build` and verify both pass with 100% line coverage maintained

## Workflow follow-up

- Archive the change after the project's review requirements are satisfied.
- Verify the archived result.
