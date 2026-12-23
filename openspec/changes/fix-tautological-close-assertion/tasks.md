# Tasks

## 1. Test correction

- [ ] 1.1 Correct the tautological assertion in the "CLOSE event stops heartbeat" test to compare `pingCount` against the pre-disconnect count, and verify the test can fail when pings arrive after disconnect
- [ ] 1.2 Decouple the mocks so `mockResponse.write` does not implicitly fire the request close handler, and verify the test triggers the close handler explicitly
- [ ] 1.3 Mutation-test the corrected assertion to confirm it bites (fails when the heartbeat leaks)

## 2. Verification

- [ ] 2.1 Run `npm run test` and verify all tests pass with 100% line coverage maintained

## Workflow follow-up

- Archive the change after the project's review requirements are satisfied.
- Verify the archived result.
