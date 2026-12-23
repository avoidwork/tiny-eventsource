# heartbeat-lifecycle Specification

## Purpose

Owns the heartbeat start/stop lifecycle, including cleanup on client disconnect and the guarantee that the heartbeat cannot be resurrected after it is stopped.

## Requirements

### Requirement: EventSource SHALL stop the heartbeat when the client disconnects

When an EventSource is initialized with a response (`res`) and the client disconnects, the heartbeat MUST be stopped and the transmit listener MUST be removed so no further pings are written to a dead socket.

#### Scenario: response-only init stops heartbeat on disconnect

- **WHEN** an EventSource is initialized with `init(undefined, res)` and `ms > 0`, then the response emits `close`
- **THEN** the heartbeat MUST be stopped, the `data` transmit listener MUST be removed, and the `close` event MUST be emitted

#### Scenario: no pings after disconnect

- **WHEN** an EventSource is initialized with `init(undefined, res)` and `ms > 0`, the response emits `close`, and time elapses
- **THEN** no further ping events MUST be emitted after the disconnect

### Requirement: EventSource SHALL not resurrect a stopped heartbeat during a tick

When `stop()` is invoked synchronously from within a heartbeat tick (e.g., from a `data` listener), the heartbeat MUST remain stopped and MUST NOT be rescheduled.

#### Scenario: stop() during a heartbeat tick stays stopped

- **WHEN** a `data` listener calls `stop()` synchronously during a heartbeat tick
- **THEN** the heartbeat MUST remain stopped and no further ping events MUST be emitted

#### Scenario: no active timer remains after stop()

- **WHEN** `stop()` is called on an EventSource with an active heartbeat
- **THEN** no heartbeat timer MUST remain active

### Requirement: EventSource SHALL restart the heartbeat on re-init

When `init()` is called again after a stop, the heartbeat MUST be restarted if `ms > 0`.

#### Scenario: re-init restarts the heartbeat

- **WHEN** an EventSource with `ms > 0` is stopped and then `init()` is called again
- **THEN** the heartbeat MUST be restarted and ping events MUST resume
