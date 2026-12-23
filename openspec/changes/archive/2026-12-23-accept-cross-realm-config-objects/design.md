# Design

## Context

The `EventSource` constructor currently detects a config object with `config instanceof Object` (see proposal.md - Why). This fails for cross-realm and null-prototype objects. The change is localized to the constructor's config detection in `src/eventsource.js`.

## Goals / Non-Goals

**Goals:**
- Accept config objects regardless of realm or prototype.
- Preserve existing behavior for non-object config values (defaults applied, no throw).

**Non-Goals:**
- No change to the public API, options, or event behavior.
- No change to how `event`, `ms`, and `msg` are validated once the object is detected.

## Decisions

- **Use `typeof config === "object" && config !== null` instead of `instanceof Object`.** This is the standard cross-realm-safe object check. `typeof` is realm-independent, and the explicit `!== null` guard excludes `null` (which `typeof` reports as `"object"`). Alternatives considered: `Object.prototype.toString.call(config) === "[object Object]"` (more verbose, and rejects class instances), and a `config.constructor` check (fails for null-prototype objects). The `typeof` approach is the simplest and matches the issue's recommended fix.
- **Keep the existing `str` (string) check unchanged.** A string config is still treated as an initial message, not a config object.

## Risks / Trade-offs

- [A class instance config is now accepted as an object] → This is intended behavior; the existing `obj` branch already handled class instances via `instanceof Object`, so behavior is preserved.
- [An array config is now treated as an object] → The spec requires arrays to fall back to defaults. The constructor reads `config.event`/`config.ms`/`config.msg`, which are `undefined` on an array, so defaults are applied. No behavior change from the current code.
