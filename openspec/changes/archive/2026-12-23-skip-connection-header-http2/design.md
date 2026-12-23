# Design

## Context

See proposal.md - Why. `init()` sets `connection: keep-alive` unconditionally, which throws `ERR_HTTP2_INVALID_HEADER_VALUE` on HTTP/2 responses.

## Goals / Non-Goals

**Goals:**
- Skip the `connection` header for HTTP/2 responses so `init()` does not throw.
- Keep setting it for HTTP/1.x responses.

**Non-Goals:**
- No change to the public API, options, or factory signature.
- No change to the SSE wire format, heartbeat, or transmit behavior.

## Decisions

**Decision: Guard the header with `res.httpVersionMajor < 2`.**
`ServerResponse` exposes `httpVersionMajor` (1 for HTTP/1.x, 2 for HTTP/2). Guarding the `connection` header with `if (res.httpVersionMajor < INT_2)` skips it for HTTP/2 while preserving HTTP/1.x behavior.
- *Alternative considered:* Wrap in try/catch. Rejected because it would swallow the error and leave the header unset silently for all versions; the version check is explicit and self-documenting.

**Decision: Add an `INT_2` constant.**
Following the project's convention of no hardcoded literals in `eventsource.js`, the version threshold lives in `src/constants.js` as `INT_2`.

## Risks / Trade-offs

- [HTTP/2 responses lose keep-alive semantics] → HTTP/2 manages connection reuse via its own protocol, so the `connection` header is not needed; skipping it is correct.
