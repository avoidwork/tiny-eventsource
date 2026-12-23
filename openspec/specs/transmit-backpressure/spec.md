# transmit-backpressure Specification

## Purpose

Defines the externally observable behavior of the SSE stream under backpressure: the producer must pause and bound its pending output when the consumer cannot keep up, and must terminate cleanly rather than buffer without bound.

## Requirements

### Requirement: Backpressure pauses the producer and bounds pending output

The system SHALL detect when the response cannot accept more data and SHALL pause the heartbeat and queue pending frames within a bounded capacity, so a slow or stalled client cannot cause unbounded memory growth.

#### Scenario: Write returns false

- **WHEN** a write to the response returns `false`
- **THEN** the heartbeat is paused and the frame is queued within the bounded buffer

#### Scenario: Bounded queue does not grow without bound

- **WHEN** the response keeps returning `false` and the pending queue reaches its capacity
- **THEN** the queue does not exceed the configured capacity

### Requirement: Stream terminates on queue overflow

The system SHALL stop the heartbeat and emit `close` when the bounded pending queue overflows, so a stalled client cannot drive server memory growth indefinitely.

#### Scenario: Queue overflow terminates the stream

- **WHEN** the pending queue exceeds its capacity
- **THEN** the heartbeat is stopped and the `close` event is emitted

### Requirement: Stream resumes after drain

The system SHALL flush the queued frames and resume the heartbeat when the response signals it can accept more data, so a recovered client resumes receiving events.

#### Scenario: Drain resumes transmission

- **WHEN** the response emits `drain` after being backpressured
- **THEN** the queued frames are flushed and the heartbeat is resumed
