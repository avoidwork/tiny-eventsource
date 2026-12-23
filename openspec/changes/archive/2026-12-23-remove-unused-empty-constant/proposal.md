# Proposal

## Why

`send(undefined)` currently writes the literal string `"undefined"` to the wire (`data: undefined`), which is confusing and leaks an implementation artifact to clients. The `EMPTY` constant exists but is not used as the default for `undefined` data.

## What Changes

- Handle `undefined` data in the transmit serialization path so it writes an empty `data:` field instead of the literal string `"undefined"`.
- Add regression tests for `send(undefined)`, `send(null)`, and `send("")`.
- No breaking changes to the public API.

## Capabilities

### New Capabilities
- `data-serialization`: Owns how message data is serialized and rendered into the SSE `data:` field, including the handling of `undefined`, `null`, and empty values.

### Modified Capabilities

## Impact

- `src/eventsource.js` — the `#serialize` method.
- `test/eventsource.js` — new regression tests.
- No dependency or public API changes.
