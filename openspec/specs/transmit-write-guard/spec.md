# transmit-write-guard Specification

## Purpose

Defines the externally observable behavior of transmission against dead responses: writes to ended or destroyed responses must never crash the process, and the stream must shut down cleanly when the response can no longer accept data.

## Requirements

### Requirement: Writes to ended or destroyed responses are safe
The system SHALL NOT write to a response that has ended or been destroyed, and MUST NOT let write failures propagate as uncaught exceptions.

#### Scenario: Send after response end
- **WHEN** a message is sent after the response has ended
- **THEN** no exception is thrown and no write is attempted

#### Scenario: Send to a destroyed response
- **WHEN** a message is sent to a destroyed response
- **THEN** no exception is thrown and no unhandled error event occurs

### Requirement: Clean shutdown on write failure
The system SHALL stop the heartbeat and emit `close` when a write fails, so the stream terminates cleanly instead of continuing against a dead response.

#### Scenario: Write throws during transmission
- **WHEN** a write to the response throws
- **THEN** the heartbeat is stopped and the `close` event is emitted
