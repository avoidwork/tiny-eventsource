## MODIFIED Requirements

### Requirement: EventSource SHALL have a stop() method that cancels the heartbeat and cannot be resurrected mid-tick

The EventSource class MUST expose a `stop()` method that cancels any pending heartbeat interval. When `stop()` is called synchronously from inside a `data` listener during a heartbeat tick, the heartbeat MUST remain stopped — the rescheduling logic MUST NOT arm a new timer after `stop()` has been invoked.

#### Scenario: stop() cancels active heartbeat

- **WHEN** an EventSource is initialized with `ms > 0` (enabling heartbeat)
- **THEN** calling `stop()` MUST clear the pending heartbeat interval so no further ping events are emitted

#### Scenario: stop() on instance without heartbeat is a no-op

- **WHEN** an EventSource is initialized with `ms === 0` (heartbeat disabled by default)
- **THEN** calling `stop()` MUST complete without error and emit no events

#### Scenario: stop() returns the EventSource instance

- **WHEN** `stop()` is called on any EventSource instance
- **THEN** the method MUST return `this` (the EventSource instance) for method chaining

#### Scenario: repeated stop() calls are safe

- **WHEN** `stop()` is called multiple times in succession
- **THEN** no errors MUST be thrown and the heartbeat MUST remain cancelled

#### Scenario: stop() called from inside a data listener during a heartbeat tick stays stopped

- **WHEN** a `data` listener calls `stop()` synchronously during a heartbeat tick
- **THEN** no further ping events MUST be emitted after the tick completes