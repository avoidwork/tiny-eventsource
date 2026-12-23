# Design

## Context

See proposal.md - Why. The current `init()` attaches a `close` handler only to `req`, and `#startHeartbeat()` uses a recursive `setTimeout` that re-arms after `send()` returns. The existing `#reqClose`/`#resClose` tracking already prevents duplicate close-handler accumulation on repeated `init()` calls, and `stop()` currently only clears the timeout handle.

## Goals / Non-Goals

**Goals:**
- Ensure `init(undefined, res)` tears down the transmit listener and heartbeat on `res` close.
- Make `stop()` idempotent and immune to mid-tick resurrection by using a `#stopped` flag.
- Preserve the existing `stop()` contract (returns `this`, no-op on non-heartbeat instances) and the re-init behavior.

**Non-Goals:**
- No public API, options, or SSE frame format changes.
- No changes to `src/constants.js`, build pipeline, or type declarations.

## Decisions

**Decision 1: Attach cleanup to `res` close as well as `req` close.**
The `init()` method already tracks `#reqClose` and `#resClose` and removes them on re-init. The `res` close handler already exists; the fix ensures it is present for response-only usage. The close handler removes the `data` listener, calls `stop()`, and emits `close`. Both `req` and `res` handlers are idempotent (removing a non-existent listener and calling `stop()` are safe), so both firing does not double-emit or double-remove.

**Decision 2: Replace recursive `setTimeout` with a single `setInterval` plus a `#stopped` flag.**
A single `setInterval` armed once in `#startHeartbeat()` avoids re-arming a new timer after the callback body runs. The interval callback checks `#stopped` at the top and clears the interval if set. `stop()` sets `#stopped = true` and clears the interval, so a `stop()` invoked synchronously from within a `data` listener during a tick cannot be resurrected. The existing `#heartbeatTimeout` field is reused to hold the interval handle.

*Alternative considered:* Keeping the recursive `setTimeout` and checking a flag before re-arming. Rejected because it still re-arms a timer after the callback body runs, leaving a window where a mid-tick `stop()` is undone.

**Decision 3: Reset `#stopped` in `init()`.**
`init()` resets `#stopped = false` before starting the heartbeat so repeated `init()` calls restart the heartbeat correctly, matching the existing re-init behavior.

## Risks / Trade-offs

- [Interval keeps the event loop alive until cleared] → `stop()` and the close handler both clear the interval, and the `#stopped` flag guards the callback; tests verify no timer remains after `stop()`.
- [Timing-sensitive regression tests] → Use adequate delays and the existing `delay` helper from `node:timers/promises`; assert on ping counts rather than exact timing.
- [Re-init must reset the flag] → `init()` explicitly resets `#stopped = false` before arming the interval.
