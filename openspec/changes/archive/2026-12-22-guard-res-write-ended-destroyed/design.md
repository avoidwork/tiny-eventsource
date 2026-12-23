# Design

## Context

`#transmit(res, arg, id)` in `src/eventsource.js` writes SSE frames to the response with no liveness check. Node throws `ERR_STREAM_WRITE_AFTER_END` synchronously when writing to an ended response, and emits an `'error'` event on the response when the socket is destroyed — unhandled, that is an uncaught exception. The heartbeat makes this reachable without caller action: a client that disconnects without the `req` close path firing guarantees writes against a dead response on the next tick.

## Decisions

### 1. Liveness check before writing
`#transmit()` returns early when `res.writableEnded || res.destroyed`. This is the primary guard — it prevents the common case (write after end) without relying on exception handling.

### 2. try/catch around the writes as a backstop
The writes are wrapped in `try`/`catch`. On failure, `stop()` is called and `close` is emitted — the stream terminates cleanly. This covers the destroyed-socket case where `write()` emits `'error'` asynchronously, and any other unexpected write failure.

### 3. Wire `res` close cleanup in `init()`
`init()` attaches a `'close'` handler to `res` (when provided) that removes the transmit listener, stops the heartbeat, and emits `close` — mirroring the existing `req` handler. This ensures disconnect cleanup happens even when only `res` is passed.

## Alternatives Considered

- **Only try/catch, no liveness check** — rejected: relying on exceptions for the common case is slower and noisier than a cheap property check.
- **Attaching an `'error'` listener to `res`** — rejected as insufficient alone: it silences the symptom but does not stop the stream or the heartbeat; the try/catch + stop + close path handles the failure properly.

## Risks / Trade-offs

- Emitting `close` on write failure means consumers see a close event they may not expect mid-stream — but it is the correct signal: the stream is dead.
- The `res` close handler and the `req` close handler can both fire; the operations (off/stop/emit) are idempotent enough for this library's lifecycle.

## Migration

None. Public API unchanged; healthy responses produce identical frames to before.