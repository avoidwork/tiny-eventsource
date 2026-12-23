# reverse-proxy-compat Specification

## Purpose

Ensures SSE streams are not buffered by reverse proxies by setting the `x-accel-buffering: no` response header, so streamed frames reach clients in real time.

## Requirements

### Requirement: EventSource SHALL set the x-accel-buffering header on responses

When `init()` is called with a response, the `x-accel-buffering: no` header MUST be set on that response so reverse proxies do not buffer the SSE stream.

#### Scenario: Header is set on a response

- **WHEN** `init()` is called with a response
- **THEN** the response has the `x-accel-buffering` header set to `no`
