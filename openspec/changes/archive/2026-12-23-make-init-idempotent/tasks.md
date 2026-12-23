# Tasks

## 1. Core Implementation

- [x] 1.1 Add private instance state to track the active `data` transmit listener and the active `req`/`res` close handlers in `src/eventsource.js`, and verify the fields are declared
- [x] 1.2 Make `init()` idempotent: remove the previously-attached transmit listener and close handlers before re-attaching on a subsequent call, and verify `listenerCount("data")` stays at 1 after repeated `init()`
- [x] 1.3 Preserve the monotonic message-id counter across re-inits by storing it as private instance state, and verify ids do not reset on repeated `init()`
- [x] 1.4 Stop any existing heartbeat before starting a new one in `init()`, and verify only one heartbeat chain runs after repeated `init()`

## 2. Regression Tests

- [x] 2.1 Add a test that calling `init()` twice does not duplicate frames on `send()`, and verify the test passes
- [x] 2.2 Add a test that only one heartbeat runs after repeated `init()`, and verify the test passes
- [x] 2.3 Add tests for `init()` with and without `req`, and `init()` after close, and verify they pass

## 3. Verification

- [x] 3.1 Run `npm run lint` and verify it passes
- [x] 3.2 Run the test suite with coverage and verify 100% line coverage is maintained
