# Proposal

## Why

The heartbeat currently sends a real SSE event (`data: ping` with `event: message`) on an interval, which fires the client's `onmessage` handler on every tick. The SSE specification recommends comment lines (starting with `:`) for keep-alive, because clients ignore them and they do not trigger `onmessage`. This change makes the heartbeat emit a comment frame instead of a `data:` event.

## What Changes

- `#startHeartbeat` in `src/eventsource.js` writes a comment frame (a line starting with `:`) directly to the response instead of emitting a `data` event.
- The comment frame is terminated by a blank line per the SSE spec (e.g., `: ping\n\n`).
- The heartbeat no longer fires the client's `onmessage`/`data` listener.
- Add a comment-frame template constant to `src/constants.js` (no hardcoded literals in `eventsource.js`).
- Add regression tests verifying the heartbeat emits a comment frame and does not fire `onmessage`.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `heartbeat-lifecycle`: The heartbeat tick now emits an SSE comment frame (starting with `:`) rather than a `data:` event, so the client's `onmessage` handler is not invoked on each tick.

## Impact

- `src/eventsource.js` — `#startHeartbeat` writes a comment frame directly to the response.
- `src/constants.js` — new comment-frame template constant.
- `test/eventsource.js` — regression tests for comment-frame emission and no `onmessage` firing.
- No public API change; `send()`, `stop()`, `init()`, and `#transmit` are unchanged.

## Non-goals

- No changes to `#transmit`, `send()`, `stop()`, `init()`, or backpressure logic.
- No changes to `dist/` build artifacts or `types/eventsource.d.ts`.
- No new public API surface.
