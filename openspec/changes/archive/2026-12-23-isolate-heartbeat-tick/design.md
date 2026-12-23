# Design

## Context

See proposal.md - Why. The defect is in `#startHeartbeat` (`src/eventsource.js`), which uses `setInterval`. The interval callback calls `this.send(this.heartbeat.msg, this.heartbeat.event)` when `listenerCount(DATA) > 0`. Because `send()` calls `this.emit(DATA, ...)` synchronously, any listener exception escapes the interval callback as an uncaught exception, crashing the process and killing the heartbeat for healthy clients.

## Goals / Non-Goals

**Goals:**
- Isolate the heartbeat tick so listener exceptions cannot escape the timer callback.
- Ensure the heartbeat keeps rescheduling regardless of listener outcome.
- Add regression tests with a throwing listener.

**Non-Goals:**
- No change to the public API, `send()`, `#transmit`, `#flush`, `#serialize`, constants, or type declarations.
- No change to heartbeat lifecycle semantics (stop/restart/backpressure).
- No change to how write failures are handled (those already stop the heartbeat and emit `close`).

## Decisions

**Decision: Wrap the `send()` call in a `try`/`catch` inside the interval callback.**

The heartbeat uses `setInterval`, so rescheduling is implicit — as long as the exception does not propagate out of the callback, the interval keeps firing on subsequent ticks. Wrapping the `send()` call in `try`/`catch` prevents the listener exception from escaping the timer callback.

- **Alternative considered:** Re-emit the exception as an `error` event. Rejected because the goal is error isolation: one misbehaving listener must not take down the stream or the process. Re-emitting as `error` would require an `error` listener to avoid crashing, and would change the public behavior contract. Swallowing the listener exception is the minimal, targeted fix consistent with the issue's stated intent.

**Decision: Scope the isolation narrowly to the `send()` call.**

The `try`/`catch` wraps only the `send()` invocation inside the heartbeat tick. It does not wrap the `#stopped` check or the `listenerCount` check. This preserves the existing behavior where `#transmit` handles write failures internally (stopping the heartbeat and emitting `close`) without the isolation interfering.

## Risks / Trade-offs

- [Listener exceptions are silently swallowed] → This is the intended behavior per the issue's error-isolation goal. Documented in the spec and design.
- [Isolation could mask a legitimate error that should stop the heartbeat] → The isolation only catches exceptions thrown by `data` listeners during `emit`. Write failures are handled inside `#transmit` (which stops the heartbeat and emits `close`) and are unaffected by this change.
- [Could break "stop() during a heartbeat tick stays stopped"] → The `#stopped` guard is checked before the `send()` call and is unaffected. Existing tests cover this behavior.

## Migration Plan

No migration required. This is a bug fix with no API or data changes. Rollback is a revert of the single `#startHeartbeat` change.

## Open Questions

None.
