# http-version-compat Specification

## Purpose

Defines how the SSE stream sets the `connection` response header across HTTP protocol versions, so HTTP/2 responses do not throw on the forbidden header.

## Requirements

### Requirement: EventSource SHALL skip the connection header on HTTP/2 responses

When `init()` is called with a response whose `httpVersionMajor` is 2 or greater, the `connection` header MUST NOT be set, so the forbidden-header throw is avoided.

#### Scenario: HTTP/2 response skips the connection header

- **WHEN** `init()` is called with a response where `httpVersionMajor >= 2`
- **THEN** the `connection` header is not set and `init()` does not throw

### Requirement: EventSource SHALL set the connection header on HTTP/1.x responses

When `init()` is called with a response whose `httpVersionMajor` is less than 2, the `connection: keep-alive` header MUST be set.

#### Scenario: HTTP/1.x response sets the connection header

- **WHEN** `init()` is called with a response where `httpVersionMajor < 2`
- **THEN** the `connection: keep-alive` header is set
