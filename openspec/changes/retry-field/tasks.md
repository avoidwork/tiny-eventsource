# Tasks

## 1. Constants

- [ ] 1.1 Add `RETRY_MSG` and `RETRY_TOKEN` constants to `src/constants.js` and verify `npm run lint` passes

## 2. Config & Implementation

- [ ] 2.1 Add a `retry` option to the `EventSource` config in `src/eventsource.js` (default: not emitted) and verify the config is parsed
- [ ] 2.2 Emit a `retry: <ms>` field in `#transmit` when the `retry` option is set, and verify the frame contains the field

## 3. Regression Tests

- [ ] 3.1 Add regression tests to `test/eventsource.js` verifying the `retry:` field is emitted when configured, omitted when not configured, and emitted as an integer (including `0`), and verify the tests pass

## 4. Verification

- [ ] 4.1 Run `npm run test` and `npm run coverage` and verify 100% line coverage is maintained

## Workflow follow-up

- Archive the change after the project's review requirements are satisfied.
- Verify the archived result.
