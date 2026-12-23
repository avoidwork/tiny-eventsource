# Design

## Context

`#transmit` currently coerces the id to an integer (`Number.isInteger(arg.id) ? arg.id : id`), discarding non-integer and string ids. The change is localized to the id handling in `src/eventsource.js`.

## Goals / Non-Goals

**Goals:**
- Honor a caller-supplied id verbatim (no integer coercion).
- Fall back to the auto-increment counter only when id is `undefined`.
- Strip CR/LF from the id to prevent field injection.

**Non-Goals:**
- No change to the public API, options, or event behavior.
- No change to the auto-increment counter semantics for omitted ids.

## Decisions

- **Use `arg.id !== undefined ? arg.id : id` instead of `Number.isInteger(arg.id) ? arg.id : id`.** This honors any caller-supplied id (string, non-integer, etc.) verbatim, and falls back to the counter only when id is omitted. Alternatives considered: keeping the integer coercion (rejected — it violates the SSE spec's opaque-string id semantics).
- **Strip CR/LF from the id before interpolation** using the existing `CR_LF` regex, matching how event names are sanitized. This prevents field injection via the id.
- **Coerce the id to a string before interpolation** so the `id:` field always carries a string value.

## Risks / Trade-offs

- [A caller-supplied non-integer id is now emitted verbatim] → This is the intended behavior per the SSE spec; it preserves `Last-Event-ID` reconnection semantics.
- [The existing test asserting non-integer id falls back to the counter must be updated] → The test at `test/eventsource.js:1118` asserts the old behavior and will be updated to assert the new behavior.
