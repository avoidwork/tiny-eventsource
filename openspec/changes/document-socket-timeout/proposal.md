# Proposal

## Why

`init()` calls `req.socket.setTimeout(0)` unconditionally when `req` is provided, disabling the socket's idle timeout for the connection. This is correct for SSE (the heartbeat is the keep-alive mechanism) but overrides any server-level socket idle-timeout policy, and the side effect is undocumented.

## What Changes

- Document the socket idle-timeout override in the `init()` JSDoc in `src/eventsource.js`.
- Document the behavior in the README's `init(req, res)` section so operators can compensate at the server level.
- No code change; this is documentation-only.

## Capabilities

### New Capabilities
<!-- None — this is a documentation-only change with no spec-level behavior change. -->

### Modified Capabilities
<!-- None. -->

## Impact

- `src/eventsource.js` — `init()` JSDoc.
- `README.md` — `init(req, res)` section.
- No runtime code, API, or dependency changes.

## Non-goals

- No change to the runtime behavior or public API.
- No change to the SSE wire format, headers, heartbeat, or transmit behavior.
