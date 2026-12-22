# Tasks

## 1. Implementation

- [x] 1.1 Wrap the `JSON.stringify` call in `#transmit()` (`src/eventsource.js`) in `try`/`catch`
- [x] 1.2 On failure, fall back to `String(data)` for the frame payload
- [x] 1.3 Ensure no exception can escape `#transmit()` through the serialization path

## 2. Tests

- [x] 2.1 Add regression test: circular reference payload does not throw and produces a frame
- [x] 2.2 Add regression test: BigInt payload does not throw and produces a frame
- [x] 2.3 Add regression test: object with throwing `toJSON()` does not throw and produces a frame
- [x] 2.4 Verify 100% line coverage is maintained (`npm test`)

## 3. Verification

- [x] 3.1 `npm run lint` passes
- [x] 3.2 `npm run build` succeeds
- [x] 3.3 No breaking changes to the public API (factory function, EventSource methods, options)