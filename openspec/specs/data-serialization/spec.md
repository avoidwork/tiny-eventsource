# data-serialization Specification

## Purpose

Owns how message data is serialized and rendered into the SSE `data:` field, including the handling of `undefined`, `null`, and empty values.

## Requirements

### Requirement: EventSource SHALL render undefined data as an empty data field

When a message is sent with `undefined` data, the system SHALL write an empty `data:` field rather than the literal string `"undefined"`.

#### Scenario: undefined data writes an empty data field

- **WHEN** `send(undefined)` is called
- **THEN** the transmitted frame contains an empty `data:` field and not the literal string `"undefined"`

### Requirement: EventSource SHALL render null data as an empty data field

When a message is sent with `null` data, the system SHALL write an empty `data:` field rather than the literal string `"null"`.

#### Scenario: null data writes an empty data field

- **WHEN** `send(null)` is called
- **THEN** the transmitted frame contains an empty `data:` field and not the literal string `"null"`

### Requirement: EventSource SHALL render empty string data as an empty data field

When a message is sent with an empty string, the system SHALL write an empty `data:` field.

#### Scenario: empty string data writes an empty data field

- **WHEN** `send("")` is called
- **THEN** the transmitted frame contains an empty `data:` field
