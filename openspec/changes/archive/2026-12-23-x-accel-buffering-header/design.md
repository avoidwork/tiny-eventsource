# Design

## Context

See proposal.md - Why. `init()` in `src/eventsource.js` already sets `content-type`, `cache-control`, and (for HTTP/1.x) `connection` headers inside the `if (res !== void 0)` block. The project convention (openspec/config.yaml, AGENTS.md) forbids hardcoded literals in `eventsource.js`; all string/number constants live in `src/constants.js`.

## Goals / Non-Goals

**Goals:**
- Set `x-accel-buffering: no` on every response passed to `init()`.
- Keep the change minimal and consistent with existing header-setting code.

**Non-Goals:**
- No change to the `connection` header logic or its HTTP/2 guard.
- No change to the SSE wire format, heartbeat, transmit, or backpressure behavior.
- No public API or type-declaration changes.

## Decisions

- **Add constants to `src/constants.js`.** Follow the existing pattern for header names/values (`CONTENT_TYPE`, `CACHE_CONTROL`, `CONNECTION`, `KEEP_ALIVE`). Add `X_ACCEL_BUFFERING = "x-accel-buffering"` and `NO = "no"`. Alternative considered: hardcoding the literal in `eventsource.js` — rejected because it violates the project's no-hardcoded-literals convention.
- **Set the header unconditionally when `res` is provided.** Unlike `connection`, `x-accel-buffering` is not a forbidden header in HTTP/2, so no `httpVersionMajor` guard is needed. Alternative considered: guarding on HTTP version — rejected as unnecessary complexity.
- **Place the call alongside the existing header calls** in the `if (res !== void 0)` block, after `cache-control` and before the `connection` guard, for readability.

## Risks / Trade-offs

- [Header name casing] → Node's `setHeader` is case-insensitive; using lowercase `x-accel-buffering` is consistent with the existing `content-type`/`cache-control`/`connection` constants.
- [No behavioral risk] → This is an additive response header with no effect on the wire format or existing tests.
