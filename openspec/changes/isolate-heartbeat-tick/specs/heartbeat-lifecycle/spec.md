# Spec Delta

## ADDED Requirements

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
