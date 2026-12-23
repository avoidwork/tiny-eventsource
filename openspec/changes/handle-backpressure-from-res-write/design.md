# Design

## Context

See proposal.md - Why. The `EventSource` class in `src/eventsource.js` transmits SSE frames via `#transmit(res, arg, id)`, which calls `res.write()` and discards the boolean return value. The heartbeat (`#startHeartbeat`) guarantees the producer never idles, so a stalled client causes unbounded buffering in Node's write queue.

## Goals / Non-Goals

**Goals:**
- Detect backpressure from `res.write()` returning `false`.
- Pause the heartbeat while backpressured so the producer stops generating frames.
- Bound the pending-frame queue and terminate the stream on overflow.
- Resume transmission and the heartbeat on `drain`.

**Non-Goals:**
- No public API change.
- No change to the SSE wire format or headers.
- No new dependencies.

## Decisions

### Decision 1: Bounded queue + terminate on overflow (not immediate termination)

`res.write()` returning `false` is a transient signal that the kernel buffer is full; it is normal under load and should pause rather than kill the stream. Terminating on the first `false` would drop healthy streams. Instead, we pause the heartbeat and queue the frame; only sustained overflow (the DoS case) terminates.

**Alternatives considered:**
- *Immediate termination on first `false`* — too aggressive; drops healthy streams under transient load.
- *Unbounded queue* — reintroduces the memory-exhaustion DoS vector.

### Decision 2: Heartbeat pause is the primary backpressure mechanism

Pausing the heartbeat stops the producer from generating new frames while the consumer is stalled. This is the simplest way to stop unbounded growth without a complex flow-control protocol.

### Decision 3: `drain` listener attached once in `init()`, removed on close

The `drain` listener is attached during `init()` alongside the existing close handlers and removed on close/termination to avoid listener leaks. This mirrors the existing `#reqClose`/`#resClose` pattern.

### Decision 4: Queue capacity as a constant in `src/constants.js`

The bounded capacity is a module constant (`BACKPRESSURE_QUEUE_MAX`) in `src/constants.js`, consistent with the project's rule that no hardcoded literals appear in `eventsource.js`.

## Risks / Trade-offs

- [A `drain` event may fire after the stream was terminated] → The `drain` handler checks the backpressured/terminated state before flushing; if the stream is no longer active it is a no-op.
- [Double-flush of the queue] → The `drain` handler drains the queue atomically and clears it before writing; a re-entrant `drain` sees an empty queue.
- [Listener leak on repeated `init()`] → The `drain` listener is removed in the same cleanup path as the existing close handlers.

## Migration Plan

No migration required; this is an internal behavior change with no public API impact. Rollback is a revert of the change.

## Open Questions

None.
