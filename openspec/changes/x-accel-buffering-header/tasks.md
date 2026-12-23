# Tasks

## 1. Implementation

- [ ] 1.1 Add `X_ACCEL_BUFFERING` and `NO` constants to `src/constants.js` and verify they are exported
- [ ] 1.2 Import the new constants in `src/eventsource.js` and call `res.setHeader(X_ACCEL_BUFFERING, NO)` in `init()` within the `if (res !== void 0)` block, and verify the header is set on a response
- [ ] 1.3 Add a regression test in `test/eventsource.js` asserting `x-accel-buffering` is set to `no` on the response, and verify the test passes
- [ ] 1.4 Run `npm run test` and `npm run coverage` and verify 100% line coverage is maintained

## Workflow follow-up

- Archive the change after the project's review requirements are satisfied.
- Verify the archived result.
