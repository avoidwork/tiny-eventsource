# Spec Delta

## Purpose

Defines the externally observable behavior of the heartbeat lifecycle: the heartbeat cannot outlive the stream, and `stop()` is final — once stopped, no further ticks are scheduled, even when `stop()` is invoked from within a heartbeat tick.

## ADDED Requirements

### Requirement: The heartbeat cannot outlive the stream
The system SHALL stop the heartbeat when the stream closes, regardless of whether the client disconnected via the request or the response.

#### Scenario: Heartbeat stops when only res is provided
- **WHEN** an EventSource is initialized with only a response (`init(undefined, res)`) and the response closes
- **THEN** the heartbeat is stopped and no further pings are scheduled

#### Scenario: No timer remains after close
- **WHEN** the stream closes after the heartbeat was running
- **THEN** no active timer remains for the instance

### Requirement: stop() is final
The system SHALL make `stop()` final: once called, no further heartbeat ticks are scheduled, including when `stop()` is invoked synchronously from a `data` listener during a heartbeat tick.

#### Scenario: stop() during a heartbeat tick
- **WHEN** a `data` listener calls `stop()` synchronously during a heartbeat tick
- **THEN** no further ticks are scheduled and no further pings are emitted

#### Scenario: stop() cannot be resurrected mid-tick
- **WHEN** `stop()` is called while the heartbeat callback is executing
- **THEN** the callback's rescheduling logic MUST NOT arm a new timer