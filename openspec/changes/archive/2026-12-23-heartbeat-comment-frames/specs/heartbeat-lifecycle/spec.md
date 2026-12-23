# Spec Delta

## ADDED Requirements

### Requirement: EventSource SHALL emit comment frames for heartbeat keep-alive

When an EventSource is initialized with `ms > 0` and a response (`res`), the heartbeat tick MUST write an SSE comment frame (a line starting with `:`) to the response instead of emitting a `data` event. The comment frame MUST be terminated by a blank line per the SSE specification, and MUST NOT invoke the client's `data`/`onmessage` handler.

#### Scenario: heartbeat emits a comment frame

- **WHEN** an EventSource with `ms > 0` is initialized with a response and the heartbeat tick fires
- **THEN** the response MUST receive a comment frame beginning with `:` and terminated by a blank line, and no `data` event MUST be emitted

#### Scenario: heartbeat does not fire the data listener

- **WHEN** an EventSource with `ms > 0` has a `data` listener and the heartbeat tick fires
- **THEN** the `data` listener MUST NOT be invoked by the heartbeat tick

#### Scenario: heartbeat comment uses the configured message

- **WHEN** an EventSource is configured with a custom `msg` and the heartbeat tick fires
- **THEN** the comment frame MUST contain the configured message text
