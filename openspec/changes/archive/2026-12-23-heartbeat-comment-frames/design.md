# Design

## Context

See proposal.md - Why. The heartbeat currently emits a real `data` event via `#startHeartbeat`, which flows through `#transmit` and produces a `data: ping` frame that fires the client's `onmessage` handler on every tick. The SSE spec recommends comment lines (starting with `:`) for keep-alive because clients ignore them.

## Goals / Non-Goals

**Goals:**
- The heartbeat tick writes an SSE comment frame (a line starting with `:`) directly to the response.
- The comment frame is terminated by a blank line per the SSE spec.
- The heartbeat no longer fires the client's `data`/`onmessage` listener.

**Non-Goals:**
- No changes to `#transmit`, `send()`, `stop()`, `init()`, or backpressure logic.
- No public API change; no changes to `dist/` or `types/`.

## Decisions

**Direct write vs. emit:** The heartbeat writes the comment frame directly to the response `res` rather than emitting a `data` event. This bypasses the `data` event chain entirely, so no client `onmessage` handler fires. This is the intended behavior per the SSE spec.

**Comment-frame template in constants:** A new `COMMENT_MSG` template (e.g., `": %MSG\n"`) and `COMMENT_TOKEN` (`"%MSG"`) are added to `src/constants.js`, mirroring the existing `DATA_MSG`/`DATA_TOKEN` pattern. This preserves the project convention of no hardcoded literals in `eventsource.js`.

**Preserve existing guards:** `#startHeartbeat` keeps the `#stopped` check and the `listenerCount(DATA) > 0` condition, so the comment is only written when a transmit listener is attached. The comment frame is written directly to `res`, so it does not fire `onmessage`.

## Risks / Trade-offs

- [Comment frame bypasses backpressure] → The comment frame is written directly via `res.write()`. Since it is a keep-alive comment (not a data event), it does not participate in the backpressure queue; this is acceptable because the comment is a lightweight keep-alive and the existing `#transmit` backpressure path is unchanged for real data events.
- [Pre-existing coverage gap at `src/eventsource.js:196-199`] → Do not regress coverage further; new tests must cover the comment-frame emission path.
