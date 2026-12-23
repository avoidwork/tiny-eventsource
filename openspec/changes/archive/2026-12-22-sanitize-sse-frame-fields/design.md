# Design

## Context

`#transmit(res, arg, id)` in `src/eventsource.js` builds SSE frames by substituting tokens in templates from `src/constants.js` (`ID_MSG`, `EVENT_MSG`, `DATA_MSG`) using `String.replace` with plain-string replacements. Caller-supplied `data`, `event`, and `id` flow in unsanitized. This enables SSE stream injection (forged frames, injected `retry:` fields), `$`-pattern corruption, and silent multi-line truncation.

## Decisions

### 1. Split data into per-line `data:` fields
Data is converted to a string and split on `/\r\n|\r|\n/`. Each line becomes `data: <line>\n`; the frame ends with a blank line. This is the SSE-spec-correct encoding for multi-line payloads (clients rejoin lines with `\n`), so it fixes injection and truncation with one mechanism. Empty lines within the payload become empty `data:` fields, which is spec-compliant.

### 2. Strip CR/LF from event names
Event names have `\r` and `\n` removed (not rejected) before interpolation. Rejection would introduce a new failure mode; the library's error model is EventEmitter-based, and a malformed event name is a caller bug best handled by sanitization. Stripping keeps the `event:` field single-line.

### 3. Coerce id to integer
`id` is passed through `Number.parseInt` (or equivalent) before interpolation. Non-integer or non-numeric ids fall back to the internal counter behavior. This prevents raw text in the `id:` field.

### 4. Replacer functions for token substitution
All `.replace(TOKEN, value)` calls become `.replace(TOKEN, () => value)`. This disables `$`-pattern interpretation in the replacement string — the minimal fix, no template engine introduced.

## Alternatives Considered

- **Throwing on CR/LF in event names** — rejected: adds a failure mode the library doesn't currently have; sanitization is sufficient.
- **A full SSE encoder library** — rejected per YAGNI (AGENTS.md 1.4): the frame format is three fields; local fixes are smaller and dependency-free.

## Risks / Trade-offs

- Existing tests asserting exact frame output for multi-line data may need updating — expected, since the old output was spec-noncompliant.
- Stripping (vs rejecting) CR/LF in event names means a caller passing a malicious event name gets a mangled event name rather than an error — acceptable, documented in the spec.

## Migration

None. The public API is unchanged; well-formed inputs produce identical frames to before (single-line data, clean event names, integer ids).