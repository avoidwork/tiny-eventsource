# Design

## Context

See proposal.md — Why. `init()` in `src/eventsource.js` currently creates a fresh `fn` closure per call and attaches it via `this.on(DATA, fn)`, plus anonymous close handlers on `req`/`res`. Nothing tracks these, so repeated calls stack. The heartbeat is a recursive `setTimeout` chain stored in `#heartbeatTimeout`; a second `init()` overwrites the field, orphaning the first chain.

## Goals / Non-Goals

**Goals:**
- Make `init()` safe to call repeatedly (re-bind semantics).
- Guarantee exactly one transmit listener, one set of close handlers, and one heartbeat timer per instance.
- Keep the public API and single-init behavior byte-identical.

**Non-Goals:**
- Backpressure handling (issue #403).
- Changing how `initial` messages are sent (still sent on each `init()`).

## Decisions

1. **Store handler references in private fields.** Keep `#transmitFn` (the current `fn`), and `#closeHandlers` as an array of `{emitter, fn}` pairs. At the top of `init()`, detach all stored handlers (`this.off(DATA, this.#transmitFn)`, `emitter.off(CLOSE, fn)` for each pair), then attach and store the new ones.
   - *Alternative considered:* throw on second `init()`. Rejected — breaks the README's documented cached-instance pattern.
   - *Alternative considered:* `removeAllListeners(DATA)`. Rejected — would also remove user-attached `data` listeners.

2. **Defensive timer clear in `#startHeartbeat()`.** Clear `#heartbeatTimeout` if non-null before assigning a new timer. Cheap, and makes the single-timer invariant local to the method that establishes it.

3. **Close handler removal is precise.** Each stored pair is removed by reference, so closing the old response after re-init does not detach the new listener (spec scenario 2).

## Risks / Trade-offs

- [Stored references add small private state] → Fields are `#`-private, initialized in the constructor, no API surface change.
- [Re-init re-sends `initial` messages] → Pre-existing behavior, unchanged; documented as-is.
- [User code relying on stacked listeners (unlikely, undocumented)] → Re-binding is the sane contract; stacking was a bug.