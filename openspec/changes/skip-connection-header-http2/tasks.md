# Tasks

## 1. Implementation

- [ ] 1.1 Add an `INT_2` constant to `src/constants.js` and verify it is exported
- [ ] 1.2 Import `INT_2` in `src/eventsource.js` and guard the `connection` header with `if (res.httpVersionMajor < INT_2)`

## 2. Regression tests

- [ ] 2.1 Add a test that `init()` skips the connection header on HTTP/2 responses
- [ ] 2.2 Add a test that `init()` sets the connection header on HTTP/1.x responses

## 3. Verification

- [ ] 3.1 Run `npm run lint` and verify it passes
- [ ] 3.2 Run the test suite with coverage and verify all tests pass with coverage maintained
