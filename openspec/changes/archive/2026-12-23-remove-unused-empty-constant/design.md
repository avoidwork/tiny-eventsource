# Design

## Context

`send(undefined)` writes the literal string `"undefined"` to the wire because `#serialize` falls through to `String(data)` for non-object values. The `EMPTY` constant exists but is only used for stripping CR/LF from event names. The change is localized to `#serialize` in `src/eventsource.js`.

## Goals / Non-Goals

**Goals:**
- Render `undefined` (and `null`) data as an empty `data:` field.
- Preserve existing behavior for strings, numbers, booleans, and objects.

**Non-Goals:**
- No change to the public API, options, or event behavior.
- No change to how `EMPTY` is used for event-name CR/LF stripping.

## Decisions

- **Handle `undefined` and `null` in `#serialize` by returning `EMPTY`.** The `EMPTY` constant is reused as the sentinel for empty data, giving it a real purpose. Alternatives considered: a dedicated `UNDEFINED` sentinel constant (unnecessary — `EMPTY` already exists), and special-casing in `#transmit` (would scatter the logic). Centralizing in `#serialize` keeps the serialization contract in one place.
- **Keep `EMPTY` in `constants.js`.** It is already used for CR/LF stripping and now also for empty data, so it is not a dead export.

## Risks / Trade-offs

- [A `null` data value now renders empty instead of `"null"`] → This is the intended behavior per the spec; it prevents the confusing literal from leaking to clients.
