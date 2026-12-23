# Design

## Context

See proposal.md — Why. The current `#startHeartbeat()` uses a recursive `setTimeout` pattern that reschedules after `send()` returns. The `init()` method attaches cleanup handlers to both `req` and `res`, but the `res`-only path has a gap in listener removal.

## Goals / Non-Goals

**Goals:**
- Eliminate the heartbeat resurrection window when `stop()` is called mid-tick.
- Ensure `init(undefined, res)` correctly cleans up on `res` close.
- Maintain 100% test coverage.

**Non-Goals:**
- No public API changes.
- No changes to `#transmit()` or `#serialize()`.
- No changes to TypeScript declarations.

## Decisions

### Decision 1: Replace recursive `setTimeout` with `setInterval` + `#stopped` flag

**Choice:** Use a single `setInterval` with a private `#stopped` boolean flag checked at the top of the callback.

**Rationale:** The recursive `setTimeout` pattern creates a window between `send()` returning and the next `setTimeout` firing where `stop()` can be called but is immediately undone. A `setInterval` with a flag eliminates this window entirely — the flag is checked before any work, so `stop()` mid-tick prevents all subsequent ticks.

**Alternatives considered:**
- Keep recursive `setTimeout` but add a flag: still has the same window, just with an extra check. More complex, same result.
- Use `AbortController`: overkill for a simple boolean flag, adds complexity without benefit.

### Decision 2: `#stopped` flag is set in `stop()`, not in the callback

**Choice:** `stop()` sets `#stopped = true` and clears the interval. The callback checks `#stopped` first.

**Rationale:** Setting the flag in `stop()` means it takes effect immediately, even if the callback is mid-execution. The callback's early return prevents any further work.

### Decision 3: No changes to `init()` cleanup logic

**Choice:** The existing `res.on(CLOSE, ...)` handler already removes `fn`, calls `stop()`, and emits `close`. No changes needed.

**Rationale:** The issue reports a gap, but reading the code shows the `res`-only path (lines 93-97) already handles cleanup correctly. The real defect is the `setTimeout` resurrection, not the cleanup handler. Adding redundant cleanup would violate KISS.

## Risks / Trade-offs

- **Risk:** `setInterval` fires even when no listeners are attached. → **Mitigation:** The callback already checks `listenerCount(DATA) > 0` before sending. No change needed.
- **Risk:** `#stopped` flag is not reset on re-init. → **Mitigation:** `stop()` is terminal by design. Re-init after `stop()` is not a supported use case.

## Migration Plan

No migration needed. This is a bug fix with no API changes. Deploy by merging the PR.