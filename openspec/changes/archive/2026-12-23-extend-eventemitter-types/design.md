# Design

## Context

See proposal.md - Why. The `types/eventsource.d.ts` declaration declares `EventSource` as a standalone class with hand-typed `emit`/`listenerCount`/`setMaxListeners` and omits `stop()`, diverging from the runtime class which extends `EventEmitter`.

## Goals / Non-Goals

**Goals:**
- Make the declaration extend `EventEmitter` so the inherited EventEmitter surface is typed.
- Declare `stop(): this`.
- Remove hand-typed declarations that duplicate the inherited EventEmitter signatures.

**Non-Goals:**
- No runtime code change.
- No change to the public JS API.

## Decisions

**Decision: Extend `EventEmitter` from `node:events` in the declaration.**
The runtime class extends `EventEmitter`, so the declaration should mirror it. Importing `EventEmitter` from `node:events` and declaring `class EventSource extends EventEmitter` gives TypeScript consumers the full EventEmitter surface (`on`, `off`, `once`, `emit`, `listenerCount`, `setMaxListeners`) with correct Node signatures, and removes the need for hand-typed overrides.
- *Alternative considered:* Keep the standalone class and hand-type every EventEmitter method. Rejected because it duplicates Node's signatures and can drift from the runtime.

**Decision: Declare `stop(): this`.**
`stop()` is a documented public method returning the instance for chaining; it must be declared explicitly since it is not part of `EventEmitter`.

## Risks / Trade-offs

- [Declaration requires `@types/node`] → The existing declaration already uses `import('node:http')`, so `@types/node` is already a required dependency; importing `EventEmitter` from `node:events` is consistent.
