# Design

## Context

See proposal.md - Why. `EventSource.init(req, res)` currently creates a fresh `fn` closure (capturing `res` and an `id` counter) on every call and attaches it via `this.on(DATA, fn)`, plus attaches `req`/`res` close handlers and starts a heartbeat. Repeated calls stack these, causing duplicate frames and a memory leak.

## Goals / Non-Goals

**Goals:**
- Make `init()` idempotent: at most one `data` transmit listener, one set of close handlers, and one heartbeat chain per instance regardless of how many times `init()` is called.
- Preserve the monotonic message-id counter across re-inits.
- Keep the public API surface unchanged.

**Non-Goals:**
- Not changing SSE framing/transmit behavior.
- Not changing `send()`/`stop()` semantics.
- Not choosing the once-per-instance contract (which would require updating the README example).

## Decisions

**Decision: Idempotent re-init rather than once-per-instance throw.**
The issue offers two options — make `init()` idempotent, or throw/document that `init()` is once-per-instance. We choose idempotent re-init because it preserves the existing README Express pattern (calling `init()` per request on a cached instance) without breaking callers, and fixes the leak at its root.
- *Alternative considered:* throw on second `init()` — rejected because it breaks the documented README usage and is a breaking change.

**Decision: Track active transmit listener and close handlers as private instance state.**
Add private fields to hold the active `data` transmit listener (`fn`) and the active `req`/`res` close handler references. On each `init()` call, if a previous transmit listener is active, `this.off(DATA, previousFn)` and remove the previously-attached close handlers before attaching new ones. This guarantees at most one `data` listener and one heartbeat chain per instance.
- *Alternative considered:* `removeAllListeners(DATA)` — rejected because it would also remove user-attached `data` listeners, breaking callers who listen for messages.

**Decision: Stop any existing heartbeat before starting a new one.**
`#startHeartbeat()` is already guarded by `#heartbeatTimeout`; ensure re-init does not create a second chain by calling `stop()` (or clearing the timeout) before starting a new heartbeat.

**Decision: Preserve the `id` counter across re-inits.**
The `id` counter is a local variable in `init()`. Move it to a private instance field so message ids remain monotonic across repeated `init()` calls, avoiding id resets that could confuse client reconnection.

## Risks / Trade-offs

- [Removing user `data` listeners] → Avoided by tracking only the internal transmit listener and removing it specifically, never calling `removeAllListeners(DATA)`.
- [Heartbeat duplication on re-init] → Mitigated by stopping any existing heartbeat before starting a new one.
- [Id counter reset on re-init] → Mitigated by storing the counter as private instance state.
