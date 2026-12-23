/**
 * tiny-eventsource
 *
 * @copyright 2026 Jason Mulligan <jason.mulligan@avoidwork.com>
 * @license BSD-3-Clause
 * @version 3.1.3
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

/** Empty string sentinel. */
const EMPTY = "";

/** SSE `id:` field template. */
const ID_MSG = "id: %ID\n";

/** Token replaced within {@link ID_MSG}. */
const ID_TOKEN = "%ID";

/** SSE `retry:` field template. */
const RETRY_MSG = "retry: %RETRY\n";

/** Token replaced within {@link RETRY_MSG}. */
const RETRY_TOKEN = "%RETRY";

/** SSE `event:` field template. */
const EVENT_MSG = "event: %EVENT\n";

/** Token replaced within {@link EVENT_MSG}. */
const EVENT_TOKEN = "%EVENT";

/** SSE `data:` field template (one line, no terminator). */
const DATA_MSG = "data: %DATA";

/** Token replaced within {@link DATA_MSG}. */
const DATA_TOKEN = "%DATA";

/** SSE comment field template (one line, no terminator). */
const COMMENT_MSG = ": %MSG\n";

/** Token replaced within {@link COMMENT_MSG}. */
const COMMENT_TOKEN = "%MSG";

/** Line terminator for SSE fields. */
const LF = "\n";

/** Blank line terminating an SSE event (follows the last data field's LF). */
const EVENT_END = "\n";

/** Regex matching CR, LF, and CRLF line boundaries. */
const LINE_BREAK = /\r\n|\r|\n/;

/** Regex matching CR and LF characters for stripping. */
const CR_LF = /[\r\n]/g;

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

/** Integer `2` sentinel. */
const INT_2 = 2;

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

/** HTTP `x-accel-buffering` header name. */
const X_ACCEL_BUFFERING = "x-accel-buffering";

/** Value disabling reverse-proxy buffering for SSE responses. */
const NO = "no";

/** The `close` event name. */
const CLOSE = "close";

/** The `drain` event name. */
const DRAIN = "drain";

/** Maximum number of pending frames buffered under backpressure before the stream terminates. */
const BACKPRESSURE_QUEUE_MAX = 10;

/** Finite cap on the number of listeners before Node emits a MaxListenersExceededWarning. */
const MAX_LISTENERS = 20;

/**
 * An EventEmitter-based abstraction over the EventSource API for streaming
 * server-sent events to HTTP clients.
 *
 * @extends EventEmitter
 */
class EventSource extends node_events.EventEmitter {
	/** @type {NodeJS.Timeout|null} */
	#heartbeatTimeout = null;

	/** @type {boolean} Guards the heartbeat interval against mid-tick resurrection. */
	#stopped = false;

	/** @type {number} Monotonic message-id counter, preserved across re-inits. */
	#id = INT_NEG_1;

	/** @type {Function|null} The active `data` transmit listener. */
	#transmitFn = null;

	/** @type {{target: object, fn: Function}|null} The active request close handler. */
	#reqClose = null;

	/** @type {{target: object, fn: Function}|null} The active response close handler. */
	#resClose = null;

	/** @type {boolean} Whether the stream is currently backpressured. */
	#backpressured = false;

	/** @type {Array<{data: unknown, event?: string, id?: unknown}>} Bounded queue of pending frames. */
	#pending = [];

	/** @type {{target: object, fn: Function}|null} The active response drain handler. */
	#drainFn = null;

	/** @type {import("node:http").ServerResponse|null} The active response, used by the heartbeat. */
	#res = null;

	/**
	 * Creates an EventSource instance with optional messages to be transmitted
	 * on successful connection.
	 *
	 * @param {EventSourceConfig|string} [config] Options object or initial event name string
	 * @param {...EventSourceArg} args Initial messages to send on connection
	 */
	constructor(config, ...args) {
		const str = typeof config === STRING,
			obj = !str && typeof config === OBJECT && config !== null;

		super();
		this.heartbeat = {
			event: obj && typeof config.event === STRING ? config.event : MESSAGE,
			ms: obj && typeof config.ms === NUMBER ? config.ms : INT_0,
			msg: obj && typeof config.msg === STRING ? config.msg : PING,
		};
		this.retry = obj && typeof config.retry === NUMBER ? config.retry : void 0;
		this.initial = str ? [config, ...args] : [...args];
		this.#heartbeatTimeout = null;
		this.#stopped = false;
		this.#id = INT_NEG_1;
		this.#transmitFn = null;
		this.#reqClose = null;
		this.#resClose = null;
		this.#backpressured = false;
		this.#pending = [];
		this.#drainFn = null;
		this.#res = null;
		this.setMaxListeners(MAX_LISTENERS);
	}

	/**
	 * Initializes the SSE stream, sets response headers, and starts the
	 * heartbeat if configured.
	 *
	 * When `req` is provided, the socket's idle timeout is disabled
	 * (`req.socket.setTimeout(0)`) so the connection stays open for the
	 * lifetime of the stream; the heartbeat is the intended keep-alive
	 * mechanism. This overrides any server-level socket idle-timeout policy
	 * for the connection, so operators relying on socket timeouts as a
	 * resource-exhaustion mitigation should account for SSE connections
	 * separately.
	 *
	 * @param {import("node:http").IncomingMessage} [req] HTTP incoming request
	 * @param {import("node:http").ServerResponse} [res] HTTP server response
	 * @returns {this} The EventSource instance
	 */
	init(req, res) {
		// Remove any previously-attached transmit listener and close handlers
		// so repeated init() calls do not accumulate listeners or heartbeat chains.
		if (this.#transmitFn !== null) {
			this.off(DATA, this.#transmitFn);
			this.#transmitFn = null;
		}
		if (this.#reqClose !== null) {
			this.#reqClose.target.off(CLOSE, this.#reqClose.fn);
			this.#reqClose = null;
		}
		if (this.#resClose !== null) {
			this.#resClose.target.off(CLOSE, this.#resClose.fn);
			this.#resClose = null;
		}
		if (this.#drainFn !== null) {
			this.#drainFn.target.off(DRAIN, this.#drainFn.fn);
			this.#drainFn = null;
		}
		this.stop();

		const fn = (arg) => this.#transmit(res, arg, ++this.#id);

		if (req !== void 0) {
			req.socket.setTimeout(INT_0);
			req.socket.setNoDelay(true);
			req.socket.setKeepAlive(true);
			const close = () => {
				this.off(DATA, fn);
				this.stop();
				this.emit(CLOSE);
			};
			req.on(CLOSE, close);
			this.#reqClose = { target: req, fn: close };
		}

		if (res !== void 0) {
			this.#res = res;
			res.statusCode = INT_200;
			res.setHeader(CONTENT_TYPE, TEXT_EVENT_STREAM);
			res.setHeader(CACHE_CONTROL, NO_STORE_MAX_AGE_0);
			res.setHeader(X_ACCEL_BUFFERING, NO);
			// `connection` is a forbidden header in HTTP/2 and throws
			// ERR_HTTP2_INVALID_HEADER_VALUE, so only set it for HTTP/1.x.
			if (res.httpVersionMajor < INT_2) {
				res.setHeader(CONNECTION, KEEP_ALIVE);
			}
			this.on(DATA, fn);
			this.#transmitFn = fn;
			const close = () => {
				this.off(DATA, fn);
				this.stop();
				this.emit(CLOSE);
			};
			res.on(CLOSE, close);
			this.#resClose = { target: res, fn: close };
			const drain = () => this.#flush(res);
			res.on(DRAIN, drain);
			this.#drainFn = { target: res, fn: drain };
		}

		this.initial.forEach((i) => this.send(i));

		if (this.heartbeat.ms > INT_0) {
			this.#stopped = false;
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
		this.#heartbeatTimeout = setInterval(() => {
			if (this.#stopped === true) {
				clearInterval(this.#heartbeatTimeout);
				this.#heartbeatTimeout = null;
				return;
			}
			if (this.listenerCount(DATA) > 0 && this.#res !== null) {
				const frame = COMMENT_MSG.replace(COMMENT_TOKEN, () => this.heartbeat.msg) + EVENT_END;
				try {
					this.#res.write(frame);
				} catch {
					// A write failure must not escape the timer callback or
					// crash the process. The interval keeps rescheduling.
				}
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

		const msgId = arg.id !== void 0 ? String(arg.id).replace(CR_LF, EMPTY) : id;
		let frame = this.retry !== void 0 ? RETRY_MSG.replace(RETRY_TOKEN, () => this.retry) : EMPTY;
		frame += ID_MSG.replace(ID_TOKEN, () => msgId);

		if (arg.event !== void 0) {
			const event = String(arg.event).replace(CR_LF, EMPTY);
			frame += EVENT_MSG.replace(EVENT_TOKEN, () => event);
		}

		for (const line of this.#serialize(arg.data).split(LINE_BREAK)) {
			frame += DATA_MSG.replace(DATA_TOKEN, () => line) + LF;
		}

		frame += EVENT_END;

		if (this.#backpressured === true) {
			this.#pending.push({ frame });
			if (this.#pending.length > BACKPRESSURE_QUEUE_MAX) {
				this.#pending = [];
				this.#backpressured = false;
				this.stop();
				this.emit(CLOSE);
			}
			return;
		}

		try {
			if (res.write(frame) === false) {
				this.#backpressured = true;
				this.stop();
			}
		} catch {
			this.stop();
			this.emit(CLOSE);
		}
	}

	/**
	 * Flushes the bounded pending queue to the response and resumes the
	 * heartbeat when the response signals it can accept more data.
	 *
	 * @private
	 * @param {import("node:http").ServerResponse} res HTTP server response
	 */
	#flush(res) {
		if (this.#backpressured === false) {
			return;
		}

		const pending = this.#pending;
		this.#pending = [];

		for (let i = 0; i < pending.length; i++) {
			try {
				if (res.write(pending[i].frame) === false) {
					this.#pending = pending.slice(i);
					return;
				}
			} catch {
				this.stop();
				this.emit(CLOSE);
				return;
			}
		}

		this.#backpressured = false;
		if (this.heartbeat.ms > INT_0) {
			this.#stopped = false;
			this.#startHeartbeat();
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
		if (data === void 0 || data === null) {
			return EMPTY;
		}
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
function eventsource(...args) {
	return new EventSource(...args);
}

exports.EventSource = EventSource;
exports.eventsource = eventsource;
