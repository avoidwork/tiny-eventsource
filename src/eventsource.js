import { EventEmitter } from "node:events";
import {
	CACHE_CONTROL,
	CLOSE,
	CONNECTION,
	CONTENT_TYPE,
	DATA,
	DATA_MSG,
	DATA_TOKEN,
	EVENT_MSG,
	EVENT_TOKEN,
	ID_MSG,
	ID_TOKEN,
	INT_0,
	INT_200,
	INT_NEG_1,
	KEEP_ALIVE,
	MESSAGE,
	NO_STORE_MAX_AGE_0,
	NUMBER,
	OBJECT,
	PING,
	STRING,
	TEXT_EVENT_STREAM,
} from "./constants.js";

/**
 * An EventEmitter-based abstraction over the EventSource API for streaming
 * server-sent events to HTTP clients.
 *
 * @extends EventEmitter
 */
export class EventSource extends EventEmitter {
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
export function eventsource(...args) {
	return new EventSource(...args);
}
