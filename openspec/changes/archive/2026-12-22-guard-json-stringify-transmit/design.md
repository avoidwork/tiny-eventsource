# Design

## Context

`#transmit(res, arg, id)` in `src/eventsource.js` serializes object data with `JSON.stringify` inside a synchronous `emit()` chain. Circular references, BigInt values, and throwing `toJSON()` methods raise `TypeError`. The exception escapes through `emit` — including from the heartbeat `setTimeout` callback — becoming an uncaught exception that terminates the process.

## Decisions

### 1. try/catch with String() fallback
The serialization step is wrapped in `try`/`catch`. On failure, `String(data)` is used as the frame payload. This keeps the frame well-formed and spec-compliant, preserves the "never swallow errors silently" principle by still transmitting something meaningful, and adds no new failure mode.

### 2. No custom serializer injection
A caller-supplied serializer is rejected per YAGNI (AGENTS.md 1.4): the present requirement is crash-resistance, not serialization flexibility. The fallback covers the requirement.

### 3. Fallback applies to the whole serialization, not per-field
The `try`/`catch` wraps the `JSON.stringify` call only; the rest of frame construction (splitting, substitution) is exception-free by construction.

## Alternatives Considered

- **Emitting an `error` event and dropping the frame** — rejected: dropping data silently is worse than a degraded frame, and the caller already receives the data event.
- **Pre-validating payloads (deep circular check)** — rejected: O(n) traversal on every send is a performance regression for a rare failure.

## Risks / Trade-offs

- The fallback `String(data)` for a circular object yields `"[object Object]"` — degraded but well-formed; acceptable for a crash-resistance fix.
- BigInt fallback via `String()` yields the numeric string — correct and lossless for display purposes.

## Migration

None. Public API unchanged; successful serialization produces identical frames to before.