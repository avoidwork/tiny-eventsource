# Tasks

## 1. Implementation

- [ ] 1.1 Replace the `config instanceof Object` check in the `EventSource` constructor (`src/eventsource.js`) with `typeof config === "object" && config !== null`, and verify the constructor still applies `event`/`ms`/`msg` defaults correctly
- [ ] 1.2 Add a regression test with a cross-realm config object (via the `vm` module) and verify its heartbeat settings are applied
- [ ] 1.3 Add a regression test with a null-prototype config object and verify its heartbeat settings are applied
- [ ] 1.4 Add regression tests for non-object config values (`null`, array) verifying defaults are applied without throwing

## 2. Verification

- [ ] 2.1 Run `npm run test` and verify all tests pass with 100% line coverage maintained

## Workflow follow-up

- Archive the change after the project's review requirements are satisfied.
- Verify the archived result.
