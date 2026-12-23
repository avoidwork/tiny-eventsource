# Tasks

## 1. Constants

- [ ] 1.1 Add `COMMENT_MSG` and `COMMENT_TOKEN` constants to `src/constants.js` and verify `npm run lint` passes

## 2. Heartbeat Implementation

- [ ] 2.1 Modify `#startHeartbeat` in `src/eventsource.js` to write a comment frame (starting with `:`) directly to the response instead of emitting a `data` event, and verify the comment frame is terminated by a blank line per the SSE spec

## 3. Regression Tests

- [ ] 3.1 Add regression tests to `test/eventsource.js` verifying the heartbeat emits a comment frame (starting with `:`) and does not fire the `data`/`onmessage` listener, and verify the tests pass

## 4. Verification

- [ ] 4.1 Run `npm run test` and `npm run coverage` and verify 100% line coverage is maintained (no regression of the pre-existing gap at `src/eventsource.js:196-199`)
