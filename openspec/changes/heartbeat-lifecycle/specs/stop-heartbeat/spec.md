# Spec Delta

## Purpose

Strengthens the stop-heartbeat capability: `stop()` becomes final — once called, the heartbeat cannot be rescheduled by any code path, including the heartbeat callback itself.

## MODIFIED Requirements

### Requirement: EventSource SHALL have a stop() method that cancels the heartbeat timeout

The EventSource class MUST expose a `stop()` method that cancels the heartbeat and marks it permanently stopped. Once stopped, the heartbeat MUST NOT be rescheduled by any code path, including the heartbeat callback itself.

#### Scenario: stop() cancels active heartbeat

- **WHEN** an EventSource is initialized with `ms > 0` (enabling heartbeat)
- **THEN** calling `stop()` MUST cancel the heartbeat so no further ping events are emitted

#### Scenario: stop() on instance without heartbeat is a no-op

- **WHEN** an EventSource is initialized with `ms === 0` (heartbeat disabled by default)
- **THEN** calling `stop()` MUST complete without error and emit no events

#### Scenario: stop() returns the EventSource instance

- **WHEN** `stop()` is called on any EventSource instance
- **THEN** the method MUST return `this` (the EventSource instance) for method chaining

#### Scenario: repeated stop() calls are safe

- **WHEN** `stop()` is called multiple times in succession
- **THEN** no errors MUST be thrown and the heartbeat MUST remain cancelled

#### Scenario: stop() during a tick is final

- **WHEN** `stop()` is called from within a heartbeat tick
- **THEN** the heartbeat MUST remain cancelled after the tick completes