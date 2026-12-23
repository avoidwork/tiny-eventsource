# Proposal

## Why

The return value of `res.write()` is ignored in `#transmit` (`src/eventsource.js`). A slow or stalled client causes Node to buffer writes in memory without bound; the heartbeat guarantees the producer never idles, so a malicious client that opens a stream and stops reading can drive server heap growth until OOM. This is a classic SSE backpressure DoS vector.

## What Changes

- `#transmit` will inspect the boolean returned by each `res.write()` call.
- When `write()` returns `false`, the stream enters a backpressured state: the heartbeat is paused and the current frame is queued in a bounded buffer.
- When the bounded queue exceeds its capacity, the stream terminates — the heartbeat is stopped and `close` is emitted.
- When the response emits `drain`, the queued frames are flushed and the heartbeat is resumed.
- A `drain` listener is attached during `init()` and removed on close/termination to avoid leaks.
- No public API change; the factory, `EventSource` methods, and options are unchanged.

## Capabilities

### New Capabilities
- `transmit-backpressure`: Defines the externally observable behavior of the stream under backpressure — pausing the heartbeat, bounding the pending-frame queue, terminating on overflow, and resuming on `drain`.

### Modified Capabilities
- (none)

## Impact

- `src/eventsource.js` — `#transmit`, `#startHeartbeat`, `init()`, `stop()`, and new private backpressure state/methods.
- `src/constants.js` — add a constant for the bounded queue capacity.
- `test/eventsource.js` — add regression tests for the backpressure policy.
- No new dependencies.

## Non-goals

- No change to the public API, options, or factory signature.
- No change to the SSE wire format or headers.
- No new dependencies.
