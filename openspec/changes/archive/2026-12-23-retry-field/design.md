# Design

## Context

See proposal.md - Why. The implementation never emits a `retry:` field, so clients use their default reconnection delay. The SSE spec supports a `retry:` field that sets the client's reconnection delay in milliseconds.

## Goals / Non-Goals

**Goals:**
- Add a `retry` option to the `EventSource` config (default: not emitted).
- Emit a `retry: <ms>` field in `#transmit` when the option is set.
- Preserve the project convention of no hardcoded literals in `eventsource.js`.

**Non-Goals:**
- No change to the heartbeat, backpressure, or `send()` behavior.
- No change to `id:` or `event:` field emission.

## Decisions

**Config option:** A `retry` option is added to the `EventSource` config object, alongside the existing `heartbeat` config. When set (a number), the `retry:` field is emitted; when unset, it is omitted. This mirrors the `heartbeat.ms` pattern.

**Retry-field template in constants:** A new `RETRY_MSG` template (e.g., `"retry: %RETRY\n"`) and `RETRY_TOKEN` (`"%RETRY"`) are added to `src/constants.js`, mirroring the existing `ID_MSG`/`ID_TOKEN` pattern.

**Emission in `#transmit`:** The `retry:` field is emitted at the top of the frame (before `id:`, `event:`, `data:`), per the SSE spec's field ordering. It is emitted only when the config `retry` value is set.

## Risks / Trade-offs

- [Retry value validation] → The `retry` value is emitted as-is when set; a non-numeric value would produce a non-numeric `retry:` field. The config is expected to be a number; no coercion is applied to preserve the caller's value.
