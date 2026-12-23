# Tiny EventSource

Tiny EventSource is a spec-compliant, EventEmitter-based abstraction over the [EventSource API](https://developer.mozilla.org/en-US/docs/Web/API/EventSource) for streaming server-sent events to HTTP clients — with keep-alive, backpressure, and injection hardening handled for you.

[![npm version](https://img.shields.io/npm/v/tiny-eventsource.svg)](https://www.npmjs.com/package/tiny-eventsource)
[![Build](https://github.com/avoidwork/tiny-eventsource/actions/workflows/ci.yml/badge.svg)](https://github.com/avoidwork/tiny-eventsource/actions)
[![Downloads](https://img.shields.io/npm/dm/tiny-eventsource.svg)](https://www.npmjs.com/package/tiny-eventsource)
[![License: BSD-3](https://img.shields.io/badge/License-BSD--3-blue.svg)](https://opensource.org/licenses/BSD-3-Clause)

<details>
<summary><strong>Table of Contents</strong></summary>

- [Installation](#installation)
- [Quick-Start](#quick-start)
- [Features](#features)
- [Usage](#usage)
- [API](#api)
  - [Constructor](#constructor)
  - [eventsource()](#eventsource)
  - [init()](#initreq-res)
  - [send()](#senddata-event-id)
  - [listenerCount()](#listenercountevent)
  - [setMaxListeners()](#setmaxlistenersn)
  - [stop()](#stop)
- [Options](#options)
- [Events](#events)
  - [close](#close)
- [Contributing](#contributing)
- [Changelog](#changelog)
- [License](#license)

</details>

## Features

- **SSE-compliant framing** — emits `id:`, `event:`, and `data:` fields per the [SSE specification](https://html.spec.whatwg.org/multipage/server-sent-events.html).
- **Heartbeat** — configurable keep-alive pings to hold connections open.
- **Backpressure handling** — bounds the pending queue and terminates cleanly when a slow client cannot keep up.
- **Injection hardening** — sanitizes event names and payloads so caller-supplied values cannot forge stream fields.
- **Dual ESM/CJS** — ships both `import` and `require` entry points.

## Installation

```bash
npm install tiny-eventsource
```

## Quick-Start

```javascript
import { eventsource } from "tiny-eventsource";

const stream = eventsource({ ms: 2e4 });
stream.init(req, res); // req/res are the Node HTTP request & response from your handler
stream.send({ data: "hello" });
```

## Usage

### Basic Express Example

```javascript
import { eventsource } from "tiny-eventsource";
import { STATUS_CODES } from "node:http";

const streams = new Map();

export function stream(req, res) {
	if (req.isAuthenticated()) {
		const id = req.user.id;

		if (!streams.has(id)) {
			streams.set(id, eventsource({ ms: 2e4 }, "connected"));
		}

		streams.get(id).init(req, res);
	} else {
		res.statusCode = 401;
		res.writeHead(res.statusCode, { "cache-control": "no-cache, must re-validate" });
		res.end(STATUS_CODES[res.statusCode]);
	}
}
```

## API

### Constructor

Creates an `EventSource` instance with optional messages to be transmitted on successful connection.

```javascript
new EventSource({event?: string, ms?: number, msg?: string}, ...msgs)
```

| Parameter | Type             | Default     | Description                                 |
| --------- | ---------------- | ----------- | ------------------------------------------- |
| config    | `object\|string` | `undefined` | Options object or initial event name string |
| ...msgs   | `string[]`       | `[]`        | Initial messages to send on connection      |

**Returns:** `EventSource` instance

### eventsource()

Factory function that creates and returns an `EventSource` instance.

```javascript
eventsource({event?: string, ms?: number, msg?: string}, ...msgs)
```

| Parameter | Type             | Default | Description                         |
| --------- | ---------------- | ------- | ----------------------------------- |
| ...args   | `string\|object` | —       | Config options and initial messages |

**Returns:** `EventSource` instance

### init(req, res)

Initializes the SSE stream, sets response headers, and starts the heartbeat if configured.

When `req` is provided, the socket's idle timeout is disabled (`req.socket.setTimeout(0)`) so the connection stays open for the lifetime of the stream; the heartbeat is the intended keep-alive mechanism. This overrides any server-level socket idle-timeout policy for the connection, so operators relying on socket timeouts as a resource-exhaustion mitigation should account for SSE connections separately.

```javascript
stream.init(req, res);
```

| Parameter | Type              | Default     | Description                                                                        |
| --------- | ----------------- | ----------- | ---------------------------------------------------------------------------------- |
| req       | `IncomingMessage` | `undefined` | HTTP incoming request — supports `socket.setTimeout`, `setNoDelay`, `setKeepAlive` |
| res       | `ServerResponse`  | `undefined` | HTTP server response — sets `Content-Type`, `Cache-Control`, `Connection` headers  |

**Returns:** `this` (`EventSource`)

### send(data[, event, id])

Emits a data event that is transmitted to the client.

```javascript
stream.send(data, event, id);
```

| Parameter | Type             | Required | Description                                 |
| --------- | ---------------- | -------- | ------------------------------------------- |
| data      | `string\|object` | yes      | Message data — objects are JSON-stringified |
| event     | `string`         | no       | Custom event name (default: `"message"`)    |
| id        | `number`         | no       | Message ID for client reconnection          |

**Returns:** `this` (`EventSource`)

### listenerCount(event)

Returns the number of listeners registered for the given event.

```javascript
stream.listenerCount("data");
```

| Parameter | Type     | Required | Description                       |
| --------- | -------- | -------- | --------------------------------- |
| event     | `string` | yes      | Event name to count listeners for |

**Returns:** `number` — listener count

### setMaxListeners(n)

Sets the maximum number of listeners for the instance. The default cap is `20`; exceeding it emits a `MaxListenersExceededWarning`. Pass `0` to disable the limit.

```javascript
stream.setMaxListeners(0);
```

| Parameter | Type     | Required | Description                                      |
| --------- | -------- | -------- | ------------------------------------------------ |
| n         | `number` | yes      | Maximum number of listeners; `0` means unlimited |

**Returns:** `this` (`EventSource`)

### stop()

Stops the heartbeat interval if one is active.

```javascript
stream.stop();
```

**Returns:** `this` (`EventSource`)

## Options

| Option  | Type     | Default     | Description                                             |
| ------- | -------- | ----------- | ------------------------------------------------------- |
| `event` | `string` | `"message"` | Event name for heartbeat/ping                           |
| `ms`    | `number` | `0`         | Heartbeat interval in milliseconds; set `> 0` to enable |
| `msg`   | `string` | `"ping"`    | Message sent for heartbeat pings                        |

## Events

### close

Emitted when an `EventSource` request is closed or the client disconnects.

```javascript
stream.on("close", () => {
	// cleanup
});
```

## Contributing

Contributions are welcome. Please open an issue or pull request against `master`.

## Changelog

See [CHANGELOG.md](CHANGELOG.md) for the release history.

## License

Copyright (c) 2026 Jason Mulligan
Licensed under the [BSD-3 License](LICENSE)
