# Design

## Context

See proposal.md - Why. The `EventSource` constructor calls `setMaxListeners(0)`, which disables Node's `MaxListenersExceededWarning`. This is the only built-in mechanism for surfacing listener accumulation, so the library both enables unbounded listener growth and hides the symptom.

## Goals / Non-Goals

**Goals:**
- Replace `setMaxListeners(0)` with a finite cap so Node's leak warning is restored.
- Keep the cap high enough that legitimate single-listener usage never warns.

**Non-Goals:**
- No change to the public API, options, or factory signature.
- No change to SSE framing, headers, heartbeat, or transmit behavior.

## Decisions

**Decision: Use a finite cap of 20 listeners.**
`setMaxListeners(MAX_LISTENERS)` with `MAX_LISTENERS = 20` restores Node's default-ish warning threshold while leaving ample headroom for the library's own internal listeners (transmit, close, drain) plus a handful of user listeners. Node's default is 10; 20 gives margin for the library's internal listeners so legitimate usage does not warn spuriously.
- *Alternative considered:* Keep `setMaxListeners(0)`. Rejected because it disables leak detection entirely, which is the defect.
- *Alternative considered:* Use Node's default (omit the call). Rejected because the library attaches several internal listeners per instance, so the default of 10 could warn on legitimate usage; an explicit cap documents the intended threshold.

**Decision: Add a named `MAX_LISTENERS` constant.**
Following the project's convention of no hardcoded literals in `eventsource.js`, the cap lives in `src/constants.js` as `MAX_LISTENERS`.

## Risks / Trade-offs

- [Legitimate usage warns spuriously] → Mitigated by choosing a cap (20) well above the library's internal listener count.
- [Warning is asynchronous] → Tests await the `process` warning event rather than asserting synchronously.
