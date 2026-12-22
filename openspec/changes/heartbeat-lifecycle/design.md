# Design

## Context

`#startHeartbeat()` in `src/eventsource.js` uses a recursive `setTimeout`: the callback sends a ping, then arms the next timer *after* `send()` returns. Two defects follow. (a) If a `data` listener calls `stop()` synchronously during a tick, `stop()` clears an already-fired timeout, then the rescheduling code arms a new one — `stop()` is silently undone. (b) Disconnect cleanup attaches only to `req`, so `init(undefined, res)` leaves the heartbeat running forever after the client vanishes (the `res` close wiring from issue 399 now covers cleanup, but the rescheduling defect remains).

## Decisions

### 1. setInterval plus a #stopped flag
The recursive `setTimeout` is replaced with a single `setInterval` stored in `#heartbeatTimeout`, plus a `#stopped` boolean. The callback checks `#stopped` at the top and returns if set. `stop()` clears the interval and sets the flag. This makes `stop()` final by construction: no code path can arm a new timer after it.

### 2. Keep the listener-count guard
The existing `listenerCount(DATA) > 0` guard stays — pings are only sent while a transmit listener is attached. The flag check is added before it.

### 3. stop() idempotence
`stop()` remains safe to call repeatedly: clearing an already-cleared interval is a no-op, and setting the flag twice is harmless.

## Alternatives Considered

- **Re-checking a flag after send() in the recursive setTimeout** — rejected: still fragile (the flag must be checked in exactly the right place); `setInterval` removes the rescheduling code path entirely.
- **Wrapping send() in try/finally to guarantee rescheduling** — rejected: the opposite of the requirement; we want stop() to prevent rescheduling, not guarantee it.

## Risks / Trade-offs

- `setInterval` drifts less predictably than recursive `setTimeout` under load — acceptable for a heartbeat whose purpose is liveness, not precision.
- The `#stopped` flag is per-instance and never reset; a stopped EventSource cannot restart its heartbeat. This matches the current API contract (no `start()` method exists).

## Migration

None. Public API unchanged; `stop()` semantics are strictly stronger (final instead of best-effort).