# type-declarations Specification

## Purpose

Defines the TypeScript type surface of the `EventSource` class: it extends `EventEmitter` and exposes `stop()`, so TypeScript consumers can use the full EventEmitter API and the documented `stop()` method without casts.

## Requirements

### Requirement: EventSource type declaration SHALL extend EventEmitter

The `EventSource` class declaration in `types/eventsource.d.ts` MUST extend `EventEmitter` from `node:events`, so TypeScript consumers can use `on`, `off`, `once`, `emit`, and `listenerCount` without casts.

#### Scenario: EventEmitter methods are typed

- **WHEN** a TypeScript consumer uses `on`, `off`, `once`, `emit`, or `listenerCount` on an `EventSource` instance
- **THEN** the calls type-check without casts

### Requirement: EventSource type declaration SHALL expose stop()

The `EventSource` class declaration MUST declare `stop(): this`, so TypeScript consumers can call `stop()` and chain it.

#### Scenario: stop() is typed

- **WHEN** a TypeScript consumer calls `stop()` on an `EventSource` instance
- **THEN** the call type-checks and returns `this` for chaining
