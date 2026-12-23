# Tasks

## 1. Implementation

- [x] 1.1 Add a `MAX_LISTENERS` constant to `src/constants.js` and verify it is exported
- [x] 1.2 Import `MAX_LISTENERS` in `src/eventsource.js` and replace `setMaxListeners(INT_0)` with `setMaxListeners(MAX_LISTENERS)` in the constructor

## 2. Regression tests

- [x] 2.1 Add a test that exceeding the finite cap emits a `MaxListenersExceededWarning`
- [x] 2.2 Add a test that normal usage within the cap does not emit a warning

## 3. Verification

- [x] 3.1 Run `npm run lint` and verify it passes
- [x] 3.2 Run the test suite with coverage and verify all tests pass with coverage maintained
