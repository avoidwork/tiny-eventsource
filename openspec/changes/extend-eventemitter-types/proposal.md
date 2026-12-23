# Proposal

## Why

The TypeScript declarations for `EventSource` omit `stop()` and do not extend `EventEmitter`, so TypeScript consumers cannot call `stop()` or use the EventEmitter surface (`on`/`off`/`once`/`emit`) without casts. The runtime class extends `EventEmitter`, but the declaration does not reflect that.

## What Changes

- Declare `export declare class EventSource extends EventEmitter` in `types/eventsource.d.ts`, importing `EventEmitter` from `node:events`.
- Add `stop(): this;` to the declaration.
- Remove the hand-typed `emit`/`listenerCount`/`setMaxListeners` declarations that are now inherited from `EventEmitter`, so the Node EventEmitter signatures are used.
- No runtime code change; this is a type-surface correctness fix.

## Capabilities

### New Capabilities
- `type-declarations`: Defines the TypeScript type surface of the `EventSource` class, including that it extends `EventEmitter` and exposes `stop()`.

### Modified Capabilities
<!-- No existing capability's requirements change; this is a new behavior. -->

## Impact

- `types/eventsource.d.ts` — the `EventSource` class declaration.
- No runtime code, build pipeline, or dependency changes.

## Non-goals

- No change to the runtime `EventSource` class or its methods.
- No change to the public JS API, options, or factory signature.
- No change to the SSE wire format, headers, heartbeat, or transmit behavior.
