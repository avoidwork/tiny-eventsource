# message-id Specification

## Purpose

Owns how the SSE `id:` field is produced, so a caller-supplied id is honored verbatim and a monotonic auto-increment counter is used only when no id is supplied.

## Requirements

### Requirement: EventSource SHALL honor a caller-supplied id verbatim

When a message is sent with an explicit `id`, the system SHALL emit that id in the `id:` field without coercion, so non-integer and string ids are preserved for `Last-Event-ID` reconnection.

#### Scenario: string id is honored verbatim

- **WHEN** `send(data, event, "custom-id")` is called
- **THEN** the transmitted frame contains `id: custom-id`

#### Scenario: non-integer id is honored verbatim

- **WHEN** `send(data, event, 42.5)` is called
- **THEN** the transmitted frame contains `id: 42.5`

### Requirement: EventSource SHALL fall back to the auto-increment counter when id is omitted

When a message is sent without an explicit `id`, the system SHALL use the monotonic auto-increment counter.

#### Scenario: omitted id uses the auto-increment counter

- **WHEN** `send(data)` is called without an id
- **THEN** the transmitted frame contains an auto-incremented `id:` value

### Requirement: EventSource SHALL strip CR/LF from the id field

The system SHALL strip CR and LF characters from a caller-supplied id before interpolation, so the id cannot inject additional SSE fields.

#### Scenario: id with CR/LF cannot inject fields

- **WHEN** `send(data, event, "evil\nretry: 0")` is called
- **THEN** the transmitted frame's `id:` field does not contain a newline and no extra field is injected
