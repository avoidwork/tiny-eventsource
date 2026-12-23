# Tasks

## 1. Implementation

- [x] 1.1 Update `#transmit` in `src/eventsource.js` to honor a caller-supplied id verbatim (`arg.id !== undefined ? arg.id : id`), strip CR/LF from the id, and coerce it to a string before interpolation; verify `send("payload", "event", "custom-id")` produces `id: custom-id`
- [x] 1.2 Update the existing test that asserts a non-integer id falls back to the counter, and verify it now asserts the id is honored verbatim
- [x] 1.3 Add a regression test for a string id and verify it is emitted verbatim
- [x] 1.4 Add a regression test for an id containing CR/LF and verify no extra field is injected

## 2. Verification

- [x] 2.1 Run `npm run test` and verify all tests pass with 100% line coverage maintained

## Workflow follow-up

- Archive the change after the project's review requirements are satisfied.
- Verify the archived result.
