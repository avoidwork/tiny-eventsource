/**
 * tiny-eventsource
 *
 * @copyright 2026 Jason Mulligan <jason.mulligan@avoidwork.com>
 * @license BSD-3-Clause
 * @version 3.1.2
 */
'use strict';

var node_events = require('node:events');

/**
 * SSE protocol constants and defaults.
 *
 * @module constants
 */

/** The `data` event name used for message transmission. */
const DATA = "data";

/** SSE `id:` field template. */
const ID_MSG = "id: %ID\n";

/** Token replaced within {@link ID_MSG}. */
const ID_TOKEN = "%ID";

/** SSE `event:` field template. */
const EVENT_MSG = "event: %EVENT\n";

/** Token replaced within {@link EVENT_MSG}. */
const EVENT_TOKEN = "%EVENT";

/** SSE `data:` field template terminated by a blank line. */
const DATA_MSG = "data: %DATA\n\n";

/** Token replaced within {@link DATA_MSG}. */
const DATA_TOKEN = "%DATA";

/** The `string` primitive type name. */
const STRING = "string";

/** The `object` primitive type name. */
const OBJECT = "object";

/** Default event name for heartbeat/ping messages. */
const MESSAGE = "message";

/** The `number` primitive type name. */
const NUMBER = "number";

/** Default heartbeat message. */
const PING = "ping";

/** Integer `-1` sentinel. */
const INT_NEG_1 = -1;

/** Integer `0` sentinel. */
const INT_0 = 0;

/** Integer `200` sentinel. */
const INT_200 = 200;

/** HTTP `content-type` header name. */
const CONTENT_TYPE = "content-type";

/** SSE media type. */
const TEXT_EVENT_STREAM = "text/event-stream";

/** HTTP `cache-control` header name. */
const CACHE_CONTROL = "cache-control";

/** Cache-control value for SSE responses. */
const NO_STORE_MAX_AGE_0 = "no-store, max-age=0";

/** HTTP `connection` header name. */
const CONNECTION = "connection";

/** HTTP keep-alive connection value. */
const KEEP_ALIVE = "keep-alive";

/** The `close` event name. */
const CLOSE = "close";

/**
 * An EventEmitter-based abstraction over the EventSource API for streaming
 * server-sent events to HTTP clients.
 *
 * @extends EventEmitter
 */
class EventSource extends node_events.EventEmitter {
	/** @type {NodeJS.Timeout|null} */
	#heartbeatTimeout = null;

	/**
	 * Creates an EventSource instance with optional messages to be transmitted
	 * on successful connection.
	 *
	 * @param {EventSourceConfig|string} [config] Options object or initial event name string
	 * @param {...EventSourceArg} args Initial messages to send on connection
	 */
	constructor(config, ...args) {
		const str = typeof config === STRING,
			obj = !str && config !== void 0 && config instanceof Object;

		super();
		this.heartbeat = {
			event: obj && typeof config.event === STRING ? config.event : MESSAGE,
			ms: obj && typeof config.ms === NUMBER ? config.ms : INT_0,
			msg: obj && typeof config.msg === STRING ? config.msg : PING,
		};
		this.initial = str ? [config, ...args] : [...args];
		this.#heartbeatTimeout = null;
		this.setMaxListeners(INT_0);
	}

	/**
	 * Initializes the SSE stream, sets response headers, and starts the
	 * heartbeat if configured.
	 *
	 * @param {import("node:http").IncomingMessage} [req] HTTP incoming request
	 * @param {import("node:http").ServerResponse} [res] HTTP server response
	 * @returns {this} The EventSource instance
	 */
	init(req, res) {
		let id = INT_NEG_1;
		const fn = (arg) => this.#transmit(res, arg, ++id);

		if (req !== void 0) {
			req.socket.setTimeout(INT_0);
			req.socket.setNoDelay(true);
			req.socket.setKeepAlive(true);
			req.on(CLOSE, () => {
				this.off(DATA, fn);
				this.stop();
				this.emit(CLOSE);
			});
		}

		if (res !== void 0) {
			res.statusCode = INT_200;
			res.setHeader(CONTENT_TYPE, TEXT_EVENT_STREAM);
			res.setHeader(CACHE_CONTROL, NO_STORE_MAX_AGE_0);
			res.setHeader(CONNECTION, KEEP_ALIVE);
			this.on(DATA, fn);
		}

		this.initial.forEach((i) => this.send(i));

		if (this.heartbeat.ms > INT_0) {
			this.#startHeartbeat();
		}

		return this;
	}

	/**
	 * Starts the heartbeat interval, sending a ping when listeners are present.
	 *
	 * @private
	 */
	#startHeartbeat() {
		this.#heartbeatTimeout = setTimeout(() => {
			if (this.listenerCount(DATA) > 0) {
				this.send(this.heartbeat.msg, this.heartbeat.event);
			}
			if (this.heartbeat.ms > INT_0) {
				this.#heartbeatTimeout = null;
				this.#startHeartbeat();
			}
		}, this.heartbeat.ms);
	}

	/**
	 * Transmits a message to the client as an SSE frame.
	 *
	 * Serialization failures (circular references, BigInt, throwing `toJSON`)
	 * are caught and fall back to `String(data)`, so no exception escapes the
	 * emit chain — including when transmission is triggered by the heartbeat
	 * timer.
	 *
	 * @private
	 * @param {import("node:http").ServerResponse} res HTTP server response
	 * @param {{data: unknown, event?: string}} arg Message payload
	 * @param {number} id Message ID
	 */
	#transmit(res, arg, id) {
		res.write(ID_MSG.replace(ID_TOKEN, id));

		if (arg.event !== void 0) {
			res.write(EVENT_MSG.replace(EVENT_TOKEN, arg.event));
		}

		res.write(DATA_MSG.replace(DATA_TOKEN, this.#serialize(arg.data)));
	}

	/**
	 * Serializes message data for transmission, falling back to a string
	 * representation when JSON serialization fails.
	 *
	 * @private
	 * @param {unknown} data Message data
	 * @returns {string} The serialized payload
	 */
	#serialize(data) {
		if (typeof data !== OBJECT) {
			return String(data);
		}

		try {
			return JSON.stringify(data);
		} catch {
			return String(data);
		}
	}

	/**
	 * Emits a data event that is transmitted to the client.
	 *
	 * @param {unknown} data Message data — objects are JSON-stringified
	 * @param {string} [event] Custom event name (default: `"message"`)
	 * @param {number} [id] Message ID for client reconnection
	 * @returns {this} The EventSource instance
	 */
	send(data, event, id) {
		this.emit(DATA, { data, event, id });

		return this;
	}

	/**
	 * Stops the heartbeat interval if one is active.
	 *
	 * @returns {this} The EventSource instance
	 */
	stop() {
		if (this.#heartbeatTimeout !== null) {
			clearTimeout(this.#heartbeatTimeout);
			this.#heartbeatTimeout = null;
		}

		return this;
	}
}

/**
 * Factory function that creates and returns an EventSource instance.
 *
 * @param {...EventSourceArg} args Config options and initial messages
 * @returns {EventSource} The EventSource instance
 */
function eventsource(...args) {
	return new EventSource(...args);
}

exports.EventSource = EventSource;
exports.eventsource = eventsource;
