# Tasks

## 1. Implementation

- [x] 1.1 Update `#serialize` in `src/eventsource.js` to return `EMPTY` for `undefined` and `null` data, and verify `send(undefined)` writes an empty data field
- [x] 1.2 Add a regression test for `send(undefined)` and verify it writes an empty data field, not the literal `"undefined"`
- [x] 1.3 Add regression tests for `send(null)` and `send("")` and verify they write empty data fields

## 2. Verification

- [x] 2.1 Run `npm run test` and verify all tests pass with 100% line coverage maintained

## Workflow follow-up

- Archive the change after the project's review requirements are satisfied.
- Verify the archived result.
