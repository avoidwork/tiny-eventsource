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

### Requirement: EventSource SHALL isolate the heartbeat tick from throwing data listeners

When a `data` listener throws during a heartbeat tick, the exception MUST NOT escape the heartbeat timer callback, MUST NOT crash the process, and MUST NOT stop the heartbeat for other listeners. The heartbeat MUST continue to reschedule and emit pings on subsequent ticks regardless of the listener outcome.

#### Scenario: throwing data listener does not crash the process

- **WHEN** an EventSource with `ms > 0` has a `data` listener that throws, and the heartbeat tick fires
- **THEN** the process MUST NOT crash and the heartbeat MUST continue to fire on subsequent ticks

#### Scenario: healthy listeners still receive pings when one listener throws

- **WHEN** an EventSource with `ms > 0` has both a throwing `data` listener and a healthy `data` listener, and the heartbeat tick fires
- **THEN** the healthy listener MUST still receive the heartbeat ping

#### Scenario: heartbeat keeps rescheduling after an intermittent throw

- **WHEN** a `data` listener throws on some heartbeat ticks but not others
- **THEN** the heartbeat MUST keep rescheduling and emitting pings on the non-throwing ticks
