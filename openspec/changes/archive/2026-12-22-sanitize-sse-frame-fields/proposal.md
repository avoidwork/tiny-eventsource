# Proposal

## Why

`#transmit()` in `src/eventsource.js` interpolates caller-supplied `data`, `event`, and `id` directly into SSE frame templates with no sanitization. A payload containing newlines can forge additional SSE frames or inject fields like `retry:` into the stream, and `$&`-style patterns in payloads are corrupted by `String.replace` pattern interpretation. Any application echoing untrusted user data through this library is exposed to client-side stream injection.

## What Changes

- Split multi-line `data` on newlines and emit one `data: <line>` field per line, per the SSE specification (also fixes silent multi-line truncation)
- Strip CR/LF characters from `event` names before interpolation
- Coerce `id` to an integer before interpolation
- Switch template substitution to replacer functions so `$&`, `` $` ``, `$'`, and `$$` in payloads pass through verbatim
- No breaking changes to the public API — `send(data, event, id)` keeps its signature and behavior for well-formed inputs

## Capabilities

### New Capabilities
- `sse-frame-sanitization`: SSE frames are constructed so caller-supplied data, event names, and ids cannot inject or forge stream fields, and multi-line payloads are transmitted spec-compliantly

### Modified Capabilities
<!-- None — stop-heartbeat requirements are unchanged -->

## Impact

- `src/eventsource.js` — `#transmit()` frame construction reworked
- `test/eventsource.js` — new regression tests for forged-frame, `$`-pattern, and CR/LF payloads; existing frame assertions may need updating
- No dependency, build, or type-declaration changes

## Non-goals

- Backpressure handling on `res.write` (tracked separately)
- Heartbeat lifecycle fixes (tracked separately)
- `JSON.stringify` exception guarding (tracked separately)