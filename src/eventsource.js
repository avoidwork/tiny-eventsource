import { EventEmitter } from "node:events";
import {
	CACHE_CONTROL,
	CLOSE,
	CONNECTION,
	CONTENT_TYPE,
	CR_LF,
	DATA,
	DATA_MSG,
	DATA_TOKEN,
	EMPTY,
	EVENT_END,
	EVENT_MSG,
	EVENT_TOKEN,
	ID_MSG,
	ID_TOKEN,
	INT_0,
	INT_200,
	INT_NEG_1,
	KEEP_ALIVE,
	LF,
	LINE_BREAK,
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

	/** @type {boolean} */
	#stopped = false;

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
			res.on(CLOSE, () => {
				this.off(DATA, fn);
				this.stop();
				this.emit(CLOSE);
			});
		}

		this.initial.forEach((i) => this.send(i));

		if (this.heartbeat.ms > INT_0) {
			this.#startHeartbeat();
		}

		return this;
	}

	/**
	 * Starts the heartbeat interval, sending a ping when listeners are present.
	 * The interval is a single `setInterval` guarded by the `#stopped` flag,
	 * so `stop()` is final even when called from within a tick.
	 *
	 * @private
	 */
	#startHeartbeat() {
		this.#heartbeatTimeout = setInterval(() => {
			if (this.#stopped === true) {
				return;
			}

			if (this.listenerCount(DATA) > 0) {
				this.send(this.heartbeat.msg, this.heartbeat.event);
			}
		}, this.heartbeat.ms);
	}

	/**
	 * Transmits a message to the client as an SSE frame.
	 *
	 * Data is split on line boundaries and emitted as one `data:` field per
	 * line per the SSE specification. CR/LF characters are stripped from
	 * event names and ids are coerced to integers, so caller-supplied values
	 * cannot inject or forge stream fields. Token substitution uses replacer
	 * functions so `$`-patterns in payloads pass through verbatim.
	 *
	 * Writes to ended or destroyed responses are skipped; write failures
	 * stop the heartbeat and emit `close` instead of propagating as
	 * uncaught exceptions. Serialization failures (circular references,
	 * BigInt, throwing `toJSON`) fall back to `String(data)`, so no
	 * exception escapes the emit chain — including when transmission is
	 * triggered by the heartbeat timer.
	 *
	 * @private
	 * @param {import("node:http").ServerResponse} res HTTP server response
	 * @param {{data: unknown, event?: string, id?: unknown}} arg Message payload
	 * @param {number} id Fallback message ID from the internal counter
	 */
	#transmit(res, arg, id) {
		if (res.writableEnded === true || res.destroyed === true) {
			return;
		}

		const msgId = Number.isInteger(arg.id) ? arg.id : id;

		try {
			res.write(ID_MSG.replace(ID_TOKEN, () => msgId));

			if (arg.event !== void 0) {
				const event = String(arg.event).replace(CR_LF, EMPTY);
				res.write(EVENT_MSG.replace(EVENT_TOKEN, () => event));
			}

			for (const line of this.#serialize(arg.data).split(LINE_BREAK)) {
				res.write(DATA_MSG.replace(DATA_TOKEN, () => line) + LF);
			}

			res.write(EVENT_END);
		} catch {
			this.stop();
			this.emit(CLOSE);
		}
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
	 * Stops the heartbeat interval permanently. Once stopped, no further
	 * ticks are scheduled — including when called from within a heartbeat
	 * tick.
	 *
	 * @returns {this} The EventSource instance
	 */
	stop() {
		this.#stopped = true;

		if (this.#heartbeatTimeout !== null) {
			clearInterval(this.#heartbeatTimeout);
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
