# transmit-error-resilience Specification

## Purpose

Defines the externally observable behavior of message serialization during transmission: a payload that cannot be JSON-serialized must never crash the process or escape the emit chain, and a well-formed SSE frame must still reach the client.

## Requirements

### Requirement: Serialization failures never crash the process
The system SHALL catch exceptions raised while serializing message data and MUST NOT let them propagate out of the transmission path, including when transmission is triggered by a timer.

#### Scenario: Circular reference payload
- **WHEN** a message whose data contains a circular reference is sent
- **THEN** no exception is thrown and the process continues running

#### Scenario: BigInt payload
- **WHEN** a message whose data contains a BigInt value is sent
- **THEN** no exception is thrown and a frame is transmitted

#### Scenario: Throwing toJSON payload
- **WHEN** a message whose data has a `toJSON()` method that throws is sent
- **THEN** no exception is thrown and a frame is transmitted

### Requirement: A well-formed frame is always transmitted
The system SHALL transmit a spec-compliant SSE frame even when serialization fails, using a string fallback representation of the data.

#### Scenario: Fallback frame on serialization failure
- **WHEN** serialization of a message's data fails
- **THEN** the client receives a well-formed frame whose data field contains the string fallback
