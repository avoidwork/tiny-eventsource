# retry-field Specification

## Purpose

Owns how the SSE `retry:` field is produced, so a server can control the client's reconnection delay in milliseconds.

## Requirements

### Requirement: EventSource SHALL emit a retry field when configured

When an EventSource is configured with a `retry` value, the system SHALL emit a `retry: <ms>` field in the transmitted frame, so the client uses the server's reconnection delay.

#### Scenario: retry field is emitted when configured

- **WHEN** an EventSource is configured with a `retry` value and a message is transmitted
- **THEN** the transmitted frame contains a `retry:` field with the configured value

#### Scenario: retry field is omitted when not configured

- **WHEN** an EventSource is not configured with a `retry` value and a message is transmitted
- **THEN** the transmitted frame does not contain a `retry:` field

### Requirement: EventSource SHALL emit the retry field as an integer

The system SHALL emit the `retry:` field value as an integer number of milliseconds, so the client can parse it as a reconnection delay.

#### Scenario: retry value of zero is emitted

- **WHEN** an EventSource is configured with a `retry` value of `0` and a message is transmitted
- **THEN** the transmitted frame contains `retry: 0`
