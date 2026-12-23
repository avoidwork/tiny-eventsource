# init-idempotency Specification

## Purpose

Defines the behavior that `EventSource.init()` may be called multiple times on a single instance without accumulating duplicate listeners, close handlers, or heartbeat chains.

## Requirements

### Requirement: init() is idempotent

The system SHALL allow `init()` to be called more than once on the same EventSource instance without accumulating duplicate `data` transmit listeners, duplicate request/response close handlers, or duplicate heartbeat chains.

#### Scenario: repeated init() does not duplicate transmit listeners

- **WHEN** `init()` is called twice on the same EventSource instance
- **THEN** only one `data` transmit listener is attached, so a single `send()` writes the frame exactly once

#### Scenario: repeated init() does not duplicate close handlers

- **WHEN** `init()` is called twice on the same EventSource instance with a request and response
- **THEN** only one close handler is attached per request/response, so a single close event triggers cleanup exactly once

#### Scenario: repeated init() does not start a second heartbeat chain

- **WHEN** `init()` is called twice on an EventSource instance with a heartbeat configured
- **THEN** only one heartbeat chain runs, so pings are emitted at the configured interval without duplication

#### Scenario: init() after close is safe

- **WHEN** `init()` is called on an EventSource instance after the stream has been closed
- **THEN** no listeners accumulate and no errors are thrown

#### Scenario: init() without request or response is safe

- **WHEN** `init()` is called without a request or response argument
- **THEN** no listeners are attached and no errors are thrown
