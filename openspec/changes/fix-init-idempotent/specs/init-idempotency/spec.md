# Spec Delta

## Purpose

Defines the behavior of repeated `init()` calls on a single EventSource instance: each call re-binds the stream to the latest request/response without accumulating listeners, close handlers, or heartbeat timers.

## ADDED Requirements

### Requirement: Repeated init re-binds without accumulating listeners

Calling `init()` more than once on the same instance SHALL remove the transmit listener and close handlers attached by the previous call before attaching new ones, so that each `send()` writes exactly one frame to the most recently initialized response.

#### Scenario: Double init produces one frame per send

- **WHEN** `init(req, res)` is called twice on one instance and `send("payload")` is called once
- **THEN** the most recent response receives exactly one SSE frame

#### Scenario: Close on the old response does not detach the new listener

- **WHEN** `init(req, resA)` is called, then `init(req, resB)`, and the `close` event fires on `resA`
- **THEN** the transmit listener attached for `resB` remains active and `send()` still writes to `resB`

### Requirement: Repeated init does not stack heartbeat timers

Calling `init()` more than once with a heartbeat configured (`ms > 0`) SHALL result in exactly one active heartbeat timer; `stop()` SHALL clear it.

#### Scenario: Double init with heartbeat yields one timer

- **WHEN** `init(req, res)` is called twice with `ms > 0`
- **THEN** only one heartbeat timer is active, and `stop()` clears it so no further pings are sent

### Requirement: Single init behavior is unchanged

Calling `init()` once on an instance SHALL behave exactly as before: headers set, transmit listener attached, initial messages sent, heartbeat started when configured.

#### Scenario: Single init unchanged

- **WHEN** `init(req, res)` is called once with initial messages and `ms > 0`
- **THEN** initial messages are transmitted, the heartbeat starts, and the close event fires on disconnect