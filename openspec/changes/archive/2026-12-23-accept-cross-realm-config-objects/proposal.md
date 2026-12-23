# Proposal

## Why

The `EventSource` constructor uses `config instanceof Object` to detect a config object. This fails for cross-realm objects (worker threads, the `vm` module) and null-prototype objects, because they have a different `Object` constructor. A valid config is silently treated as "not an object", so `event`, `ms`, and `msg` heartbeat settings are dropped without warning.

## What Changes

- Replace the `config instanceof Object` check in the constructor with `typeof config === "object" && config !== null`, so cross-realm and null-prototype config objects are accepted.
- Add regression tests covering a cross-realm (vm) config, a null-prototype config, and the existing edge cases (null config, array config, class instance config).
- No breaking changes to the public API.

## Capabilities

### New Capabilities
- `config-parsing`: Owns how the `EventSource` constructor interprets its configuration argument — detecting a config object, and applying the `event`, `ms`, and `msg` heartbeat settings.

### Modified Capabilities

## Impact

- `src/eventsource.js` — the constructor's config detection logic.
- `test/eventsource.js` — new regression tests.
- No dependency or public API changes.
