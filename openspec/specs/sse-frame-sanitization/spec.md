# sse-frame-sanitization Specification

## Purpose

Defines the externally observable behavior of SSE frame construction: caller-supplied data, event names, and message ids must never be able to inject or forge stream fields, and multi-line payloads must be transmitted in a spec-compliant form that clients reassemble correctly.

## Requirements

### Requirement: Multi-line data is transmitted as multiple data fields
The system SHALL split message data on CR, LF, and CRLF boundaries and emit one `data:` field per line, followed by a blank line terminating the event. Clients MUST be able to reassemble the original payload.

#### Scenario: Payload containing newlines
- **WHEN** a message with data `"line1\nline2"` is sent
- **THEN** the stream contains `data: line1` and `data: line2` as separate fields, and the client receives both lines

#### Scenario: Payload attempting frame forgery
- **WHEN** a message with data containing `\n\n` followed by additional SSE fields is sent
- **THEN** the injected content appears only as `data:` field content and cannot create a new event or inject non-data fields

### Requirement: Event names cannot inject stream fields
The system SHALL strip CR and LF characters from event names before writing the `event:` field.

#### Scenario: Event name containing newlines
- **WHEN** a message is sent with an event name containing `\n` or `\r`
- **THEN** the `event:` field contains a single line and no additional fields are injected

### Requirement: Message ids are integers
The system SHALL coerce message ids to integers before writing the `id:` field.

#### Scenario: Non-integer id
- **WHEN** a message is sent with a non-integer id
- **THEN** the `id:` field contains an integer value and no raw payload text

### Requirement: Payload special characters pass through verbatim
The system SHALL NOT interpret `$&`, `` $` ``, `$'`, `$$`, or `$1`-style patterns within message data or event names as replacement patterns.

#### Scenario: Payload containing dollar patterns
- **WHEN** a message with data containing `$&` or `$$` is sent
- **THEN** the `data:` field contains the payload exactly as supplied
