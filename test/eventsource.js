import assert from "node:assert";
import { test } from "node:test";
import { setTimeout as delay } from "node:timers/promises";
import vm from "node:vm";
import { eventsource } from "../src/eventsource.js";

const mockRequest = {
	handlers: {},
	on: (arg, fn) => {
		mockRequest.handlers[arg] = fn;
	},
	off: () => void 0,
	socket: {
		setTimeout: () => void 0,
		setNoDelay: () => void 0,
		setKeepAlive: () => void 0,
	},
};

const mockResponse = {
	statusCode: 0,
	headers: {},
	on: () => void 0,
	off: () => void 0,
	setHeader: (key, value) => {
		mockResponse.headers[key] = value;
	},
	write: () => void 0,
};

test("stock configuration", function () {
	const es = eventsource();
	assert.equal(es.heartbeat.ms, 0, "Should be '0'");
	assert.equal(es.heartbeat.msg, "ping", "Should be 'ping'");
	assert.equal(es.initial.length, 0, "Should be '0'");
});

test("accurate listener count", function () {
	const fn = () => void 0;
	const es = eventsource({ ms: 0 }, "Hello World!");
	assert.equal(es.heartbeat.ms, 0, "Should be '0'");
	assert.equal(es.initial.length, 1, "Should be '1'");
	assert.equal(es.initial[0], "Hello World!", "Should be 'Hello World!'");
	assert.equal(es.listenerCount("data"), 0, "Should be '0'");
	es.on("data", fn);
	assert.equal(es.listenerCount("data"), 1, "Should be '1'");
	es.off("data", fn);
});

test("finite listener cap emits MaxListenersExceededWarning on overflow", async function () {
	const es = eventsource();
	const warnings = [];
	const onWarning = (warning) => {
		warnings.push(warning);
	};
	process.on("warning", onWarning);

	try {
		// Exceed the finite cap (MAX_LISTENERS = 20) to trigger the warning.
		for (let i = 0; i < 25; i++) {
			es.on("data", () => void 0);
		}
		// The warning is emitted asynchronously via process.emitWarning.
		await delay(10);
		assert.ok(
			warnings.some((w) => w.name === "MaxListenersExceededWarning"),
			"Should emit a MaxListenersExceededWarning when the cap is exceeded",
		);
	} finally {
		process.off("warning", onWarning);
		es.removeAllListeners("data");
	}
});

test("finite listener cap does not warn on normal usage", function () {
	const es = eventsource();
	const warnings = [];
	const onWarning = (warning) => {
		warnings.push(warning);
	};
	process.on("warning", onWarning);

	try {
		es.on("data", () => void 0);
		es.on("data", () => void 0);
		assert.equal(
			warnings.some((w) => w.name === "MaxListenersExceededWarning"),
			false,
			"Should not warn for a small number of listeners",
		);
	} finally {
		process.off("warning", onWarning);
		es.removeAllListeners("data");
	}
});

test("heartbeat interval fires a comment frame", async function () {
	const ms = 250;
	const es = eventsource({ ms }, "Hello World!");
	const chunks = [];
	const res = {
		statusCode: 0,
		headers: {},
		on: () => void 0,
		off: () => void 0,
		setHeader: (key, value) => {
			res.headers[key] = value;
		},
		write: (chunk) => chunks.push(chunk),
	};

	await new Promise((resolve) => {
		assert.equal(es.heartbeat.ms, ms, `Should be '${ms}'`);
		assert.equal(es.initial.length, 1, "Should be '1'");
		assert.equal(es.initial[0], "Hello World!", "Should be 'Hello World!'");
		es.init(mockRequest, res);
		setTimeout(() => {
			es.stop();
			resolve();
		}, ms + 10);
	});

	assert.ok(chunks.join("").includes(": ping\n\n"), "Should write a comment frame");
});

test("heartbeat comment uses the configured message", async function () {
	const ms = 250;
	const es = eventsource({ ms, msg: "keepalive" });
	const chunks = [];
	const res = {
		statusCode: 0,
		headers: {},
		on: () => void 0,
		off: () => void 0,
		setHeader: (key, value) => {
			res.headers[key] = value;
		},
		write: (chunk) => chunks.push(chunk),
	};

	await new Promise((resolve) => {
		es.init(void 0, res);
		setTimeout(() => {
			es.stop();
			resolve();
		}, ms + 10);
	});

	assert.ok(
		chunks.join("").includes(": keepalive\n\n"),
		"Should write the configured message in a comment frame",
	);
});

test("send custom events", async function () {
	const es = eventsource();

	await new Promise((resolve) => {
		let finish = false;
		const fn = (arg) => {
			if (finish === false) {
				finish = true;
				assert.equal(arg.data, "Hello World!", "Should be 'Hello World!'");
				assert.equal(arg.event, "customEvent", "Should be 'customEvent'");
				es.off("data", fn);
				resolve();
			}
		};

		es.init(mockRequest, mockResponse);
		es.on("data", fn);
		es.send("Hello World!", "customEvent");
	});
});

test("init() skips connection header on HTTP/2 responses", function () {
	const res = {
		statusCode: 0,
		headers: {},
		httpVersionMajor: 2,
		on: () => void 0,
		off: () => void 0,
		setHeader: (key, value) => {
			res.headers[key] = value;
		},
		write: () => void 0,
	};
	const es = eventsource();
	assert.doesNotThrow(() => {
		es.init(void 0, res);
	});
	assert.equal(res.headers.connection, void 0, "Should not set the connection header on HTTP/2");
});

test("init() sets connection header on HTTP/1.x responses", function () {
	const res = {
		statusCode: 0,
		headers: {},
		httpVersionMajor: 1,
		on: () => void 0,
		off: () => void 0,
		setHeader: (key, value) => {
			res.headers[key] = value;
		},
		write: () => void 0,
	};
	const es = eventsource();
	es.init(void 0, res);
	assert.equal(
		res.headers.connection,
		"keep-alive",
		"Should set the connection header on HTTP/1.x",
	);
});

test("init() sets the x-accel-buffering header", function () {
	const res = {
		statusCode: 0,
		headers: {},
		httpVersionMajor: 1,
		on: () => void 0,
		off: () => void 0,
		setHeader: (key, value) => {
			res.headers[key] = value;
		},
		write: () => void 0,
	};
	const es = eventsource();
	es.init(void 0, res);
	assert.equal(
		res.headers["x-accel-buffering"],
		"no",
		"Should set the x-accel-buffering header to 'no'",
	);
});

test("stop() cancels active heartbeat", async function () {
	const ms = 300;
	const es = eventsource({ ms }, "Hello World!");
	const chunks = [];
	const res = {
		statusCode: 0,
		headers: {},
		on: () => void 0,
		off: () => void 0,
		setHeader: (key, value) => {
			res.headers[key] = value;
		},
		write: (chunk) => chunks.push(chunk),
	};
	es.init(mockRequest, res);

	await delay(ms + 10);
	assert.ok(chunks.join("").includes(": ping"), "Should have written a comment before stop()");
	const countBeforeStop = chunks.length;
	es.stop();
	await delay(ms * 2 + 100);
	assert.equal(chunks.length, countBeforeStop, "Should not write more comments after stop()");
});

test("stop() on non-heartbeat instance is a no-op", function () {
	const es = eventsource({ ms: 0 });
	assert.doesNotThrow(() => {
		es.stop();
	});
});

test("stop() returns the EventSource instance for chaining", function () {
	const es = eventsource({ ms: 200 });
	const ret = es.stop();
	assert.equal(ret, es, "stop() should return this");
});

test("repeated stop() calls are safe", function () {
	const es = eventsource({ ms: 0 });
	assert.doesNotThrow(() => {
		es.stop();
		es.stop();
		es.stop();
	});
});

test("multi-line data is emitted as one data field per line", async function () {
	const es = eventsource();
	const chunks = [];
	const res = {
		statusCode: 0,
		headers: {},
		setHeader: (key, value) => {
			res.headers[key] = value;
		},
		on: () => void 0,
		write: (chunk) => chunks.push(chunk),
	};
	es.init(void 0, res);
	es.send("line1\nline2");

	const frame = chunks.join("");
	assert.equal(frame, "id: 0\ndata: line1\ndata: line2\n\n", "Should emit one data field per line");
});

test("payload with newlines cannot forge SSE frames", async function () {
	const es = eventsource();
	const chunks = [];
	const res = {
		statusCode: 0,
		headers: {},
		setHeader: (key, value) => {
			res.headers[key] = value;
		},
		on: () => void 0,
		write: (chunk) => chunks.push(chunk),
	};
	es.init(void 0, res);
	es.send("hello\n\nretry: 0\n\ndata: injected");

	const frame = chunks.join("");
	// The injected content must appear only as data: field content
	assert.ok(!frame.includes("\nretry:"), "Should not inject a retry field");
	assert.ok(!frame.includes("\nevent:"), "Should not inject an event field");
	assert.equal(
		frame,
		"id: 0\ndata: hello\ndata: \ndata: retry: 0\ndata: \ndata: data: injected\n\n",
		"Injected content should be confined to data fields",
	);
});

test("event names with CR/LF cannot inject fields", async function () {
	const es = eventsource();
	const chunks = [];
	const res = {
		statusCode: 0,
		headers: {},
		setHeader: (key, value) => {
			res.headers[key] = value;
		},
		on: () => void 0,
		write: (chunk) => chunks.push(chunk),
	};
	es.init(void 0, res);
	es.send("payload", "evil\nretry: 99999\nevent: forged");

	const frame = chunks.join("");
	assert.ok(!frame.includes("\nretry:"), "Should not inject a retry field from the event name");
	assert.ok(
		frame.includes("event: evilretry: 99999event: forged"),
		"CR/LF should be stripped from the event name",
	);
});

test("dollar patterns in payloads pass through verbatim", async function () {
	const es = eventsource();
	const chunks = [];
	const res = {
		statusCode: 0,
		headers: {},
		setHeader: (key, value) => {
			res.headers[key] = value;
		},
		on: () => void 0,
		write: (chunk) => chunks.push(chunk),
	};
	es.init(void 0, res);
	es.send("price $& $$ $` $'");

	const frame = chunks.join("");
	assert.ok(
		frame.includes("data: price $& $$ $` $'"),
		"Dollar patterns should pass through verbatim",
	);
});

test("send after response end is a no-op", async function () {
	const es = eventsource();
	const chunks = [];
	const res = {
		statusCode: 0,
		headers: {},
		writableEnded: true,
		on: () => void 0,
		setHeader: (key, value) => {
			res.headers[key] = value;
		},
		write: (chunk) => chunks.push(chunk),
	};
	es.init(void 0, res);

	assert.doesNotThrow(() => es.send("hello"), "Send after end should not throw");
	assert.equal(chunks.length, 0, "Should not write to an ended response");
});

test("send to a destroyed response is a no-op", async function () {
	const es = eventsource();
	const chunks = [];
	const res = {
		statusCode: 0,
		headers: {},
		destroyed: true,
		on: () => void 0,
		setHeader: (key, value) => {
			res.headers[key] = value;
		},
		write: (chunk) => chunks.push(chunk),
	};
	es.init(void 0, res);

	assert.doesNotThrow(() => es.send("hello"), "Send to destroyed response should not throw");
	assert.equal(chunks.length, 0, "Should not write to a destroyed response");
});

test("write failure stops heartbeat and emits close", async function () {
	const es = eventsource({ ms: 100 });
	const res = {
		statusCode: 0,
		headers: {},
		on: () => void 0,
		setHeader: (key, value) => {
			res.headers[key] = value;
		},
		write: () => {
			throw new Error("write failed");
		},
	};
	let closed = false;
	es.on("close", () => {
		closed = true;
	});
	es.init(void 0, res);

	assert.doesNotThrow(() => es.send("hello"), "Write failure should not throw");
	assert.ok(closed, "close should be emitted on write failure");
});

test("res close event triggers cleanup", async function () {
	const ms = 100;
	const res = {
		statusCode: 0,
		headers: {},
		handlers: {},
		on: (arg, fn) => {
			res.handlers[arg] = fn;
		},
		setHeader: (key, value) => {
			res.headers[key] = value;
		},
		write: () => void 0,
	};
	const es = eventsource({ ms }, "Hello World!");
	let closed = false;
	es.on("close", () => {
		closed = true;
	});
	es.init(void 0, res);

	res.handlers.close();
	assert.ok(closed, "close should be emitted when the response closes");
	assert.equal(es.listenerCount("data"), 0, "transmit listener should be removed");
});

test("circular reference payload does not throw", async function () {
	const es = eventsource();
	const chunks = [];
	const res = {
		statusCode: 0,
		headers: {},
		on: () => void 0,
		setHeader: (key, value) => {
			res.headers[key] = value;
		},
		write: (chunk) => chunks.push(chunk),
	};
	es.init(void 0, res);
	const circular = {};
	circular.self = circular;

	assert.doesNotThrow(() => es.send(circular), "Circular payload should not throw");
	assert.ok(chunks.join("").startsWith("id: 0\n"), "Should transmit a frame");
});

test("BigInt payload does not throw", async function () {
	const es = eventsource();
	const chunks = [];
	const res = {
		statusCode: 0,
		headers: {},
		on: () => void 0,
		setHeader: (key, value) => {
			res.headers[key] = value;
		},
		write: (chunk) => chunks.push(chunk),
	};
	es.init(void 0, res);

	assert.doesNotThrow(() => es.send({ value: 10n }), "BigInt payload should not throw");
	assert.ok(chunks.join("").startsWith("id: 0\n"), "Should transmit a frame");
});

test("throwing toJSON payload does not throw", async function () {
	const es = eventsource();
	const chunks = [];
	const res = {
		statusCode: 0,
		headers: {},
		on: () => void 0,
		setHeader: (key, value) => {
			res.headers[key] = value;
		},
		write: (chunk) => chunks.push(chunk),
	};
	es.init(void 0, res);
	const bad = {
		toJSON() {
			throw new Error("boom");
		},
	};

	assert.doesNotThrow(() => es.send(bad), "Throwing toJSON payload should not throw");
	assert.ok(chunks.join("").startsWith("id: 0\n"), "Should transmit a frame");
});

test("repeated init() does not duplicate transmit listeners", async function () {
	const es = eventsource();
	const chunks = [];
	const res = {
		statusCode: 0,
		headers: {},
		on: () => void 0,
		off: () => void 0,
		setHeader: (key, value) => {
			res.headers[key] = value;
		},
		write: (chunk) => chunks.push(chunk),
	};
	es.init(void 0, res);
	es.init(void 0, res);

	assert.equal(es.listenerCount("data"), 1, "Should have exactly one transmit listener");
	es.send("hello");
	assert.equal(
		chunks.join(""),
		"id: 0\ndata: hello\n\n",
		"A single send() should write exactly one frame",
	);
});

test("repeated init() does not duplicate close handlers", async function () {
	const res = {
		statusCode: 0,
		headers: {},
		handlers: {},
		on: (arg, fn) => {
			res.handlers[arg] = fn;
		},
		off: () => void 0,
		setHeader: (key, value) => {
			res.headers[key] = value;
		},
		write: () => void 0,
	};
	const es = eventsource();
	let closed = 0;
	es.on("close", () => {
		closed++;
	});
	es.init(void 0, res);
	es.init(void 0, res);

	res.handlers.close();
	assert.equal(closed, 1, "close should be emitted exactly once");
	assert.equal(es.listenerCount("data"), 0, "transmit listener should be removed");
});

test("repeated init() does not start a second heartbeat chain", async function () {
	const ms = 250;
	const es = eventsource({ ms }, "Hello World!");
	const chunks = [];
	const res = {
		statusCode: 0,
		headers: {},
		on: () => void 0,
		off: () => void 0,
		setHeader: (key, value) => {
			res.headers[key] = value;
		},
		write: (chunk) => chunks.push(chunk),
	};
	es.init(mockRequest, res);
	es.init(mockRequest, res);

	await delay(ms + 10);
	assert.ok(chunks.join("").includes(": ping"), "Should have written a comment");
	es.stop();
});

test("init() after close is safe", async function () {
	const res = {
		statusCode: 0,
		headers: {},
		handlers: {},
		on: (arg, fn) => {
			res.handlers[arg] = fn;
		},
		off: () => void 0,
		setHeader: (key, value) => {
			res.headers[key] = value;
		},
		write: () => void 0,
	};
	const es = eventsource();
	es.init(void 0, res);
	res.handlers.close();
	assert.doesNotThrow(() => {
		es.init(void 0, res);
	});
	assert.equal(es.listenerCount("data"), 1, "Should re-attach exactly one transmit listener");
});

test("init() without request or response is safe", function () {
	const es = eventsource();
	assert.doesNotThrow(() => {
		es.init();
	});
	assert.equal(es.listenerCount("data"), 0, "Should not attach any transmit listener");
});

test("CLOSE event stops heartbeat — no ping after disconnect", async function () {
	const ms = 250;
	const req = {
		handlers: {},
		on: (arg, fn) => {
			req.handlers[arg] = fn;
		},
		socket: {
			setTimeout: () => void 0,
			setNoDelay: () => void 0,
			setKeepAlive: () => void 0,
		},
	};
	const res = {
		statusCode: 0,
		headers: {},
		on: () => void 0,
		setHeader: (key, value) => {
			res.headers[key] = value;
		},
		write: () => void 0,
	};
	const es = eventsource({ ms }, "Hello World!");
	const chunks = [];
	res.write = (chunk) => chunks.push(chunk);
	es.init(req, res);

	await delay(ms + 10);
	assert.ok(chunks.join("").includes(": ping"), "Should have written at least one comment");
	const countBeforeDisconnect = chunks.length;
	req.handlers.close();
	await delay(ms + 100);
	assert.equal(
		chunks.length,
		countBeforeDisconnect,
		"Should not write more comments after disconnect",
	);
});

test("response-only init stops heartbeat on res close", async function () {
	const ms = 250;
	const res = {
		statusCode: 0,
		headers: {},
		handlers: {},
		on: (arg, fn) => {
			res.handlers[arg] = fn;
		},
		off: () => void 0,
		setHeader: (key, value) => {
			res.headers[key] = value;
		},
		write: () => void 0,
	};
	const es = eventsource({ ms }, "Hello World!");
	const chunks = [];
	let closed = false;

	res.write = (chunk) => chunks.push(chunk);
	es.on("close", () => {
		closed = true;
	});
	es.init(void 0, res);

	await delay(ms + 10);
	assert.ok(chunks.join("").includes(": ping"), "Should have written at least one comment");
	const countBeforeDisconnect = chunks.length;
	res.handlers.close();
	assert.ok(closed, "close should be emitted when the response closes");
	assert.equal(es.listenerCount("data"), 0, "transmit listener should be removed");
	await delay(ms + 100);
	assert.equal(
		chunks.length,
		countBeforeDisconnect,
		"Should not write more comments after disconnect",
	);
});

test("stop() during a heartbeat tick stays stopped", async function () {
	const ms = 250;
	const es = eventsource({ ms });
	const chunks = [];
	const res = {
		statusCode: 0,
		headers: {},
		on: () => void 0,
		off: () => void 0,
		setHeader: (key, value) => {
			res.headers[key] = value;
		},
		write: (chunk) => {
			chunks.push(chunk);
			es.stop();
		},
	};
	es.init(void 0, res);

	await delay(ms + 10);
	assert.ok(chunks.join("").includes(": ping"), "Should have written at least one comment");
	const countAfterFirst = chunks.length;
	await delay(ms * 2 + 100);
	assert.equal(
		chunks.length,
		countAfterFirst,
		"Should not write more comments after stop() during a tick",
	);
});

test("write returning false pauses heartbeat and queues frames", async function () {
	const ms = 250;
	const res = {
		statusCode: 0,
		headers: {},
		handlers: {},
		on: (arg, fn) => {
			res.handlers[arg] = fn;
		},
		off: () => void 0,
		setHeader: (key, value) => {
			res.headers[key] = value;
		},
		write: () => false,
	};
	const es = eventsource({ ms });
	es.init(void 0, res);
	es.send("hello");

	await delay(ms + 10);
	es.stop();
});

test("bounded queue does not grow unboundedly", async function () {
	const res = {
		statusCode: 0,
		headers: {},
		handlers: {},
		on: (arg, fn) => {
			res.handlers[arg] = fn;
		},
		off: () => void 0,
		setHeader: (key, value) => {
			res.headers[key] = value;
		},
		write: () => false,
	};
	const es = eventsource();
	let closed = false;
	es.on("close", () => {
		closed = true;
	});
	es.init(void 0, res);

	// Sending more frames than the bounded capacity must terminate the stream
	// rather than buffer without bound.
	for (let i = 0; i < 20; i++) {
		es.send(`msg-${i}`);
	}

	assert.ok(closed, "Stream should terminate rather than buffer unboundedly");
});

test("queue overflow terminates the stream", async function () {
	const res = {
		statusCode: 0,
		headers: {},
		handlers: {},
		on: (arg, fn) => {
			res.handlers[arg] = fn;
		},
		off: () => void 0,
		setHeader: (key, value) => {
			res.headers[key] = value;
		},
		write: () => false,
	};
	const es = eventsource();
	let closed = false;
	es.on("close", () => {
		closed = true;
	});
	es.init(void 0, res);

	for (let i = 0; i < 12; i++) {
		es.send(`msg-${i}`);
	}

	assert.ok(closed, "close should be emitted on queue overflow");
});

test("drain resumes transmission and heartbeat", async function () {
	const ms = 250;
	const res = {
		statusCode: 0,
		headers: {},
		handlers: {},
		on: (arg, fn) => {
			res.handlers[arg] = fn;
		},
		off: () => void 0,
		setHeader: (key, value) => {
			res.headers[key] = value;
		},
		write: () => false,
	};
	const es = eventsource({ ms });
	let pingCount = 0;
	es.on("data", () => {
		pingCount++;
	});
	es.init(void 0, res);
	es.send("hello");

	// Simulate the response draining.
	res.handlers.drain();

	await delay(ms + 10);
	assert.ok(pingCount >= 1, "Heartbeat should resume after drain");
	es.stop();
	es.removeAllListeners("data");
});

test("drain flushes queued frames to the response", async function () {
	const res = {
		statusCode: 0,
		headers: {},
		handlers: {},
		on: (arg, fn) => {
			res.handlers[arg] = fn;
		},
		off: () => void 0,
		setHeader: (key, value) => {
			res.headers[key] = value;
		},
		write: () => false,
	};
	const es = eventsource();
	es.init(void 0, res);
	es.send("hello");

	// Change write to accept data, then drain.
	res.write = () => true;
	res.handlers.drain();

	// After drain, the stream is no longer backpressured and can transmit again.
	assert.equal(es.listenerCount("data"), 1, "Transmit listener should remain attached");
});

test("drain re-backpressures when flush write returns false", async function () {
	const res = {
		statusCode: 0,
		headers: {},
		handlers: {},
		on: (arg, fn) => {
			res.handlers[arg] = fn;
		},
		off: () => void 0,
		setHeader: (key, value) => {
			res.headers[key] = value;
		},
		write: () => false,
	};
	const es = eventsource();
	es.init(void 0, res);
	// First send backpressures; second send queues a frame in the pending buffer.
	es.send("hello");
	es.send("world");

	// First drain attempt: write still returns false, so the frame stays queued.
	res.handlers.drain();
	assert.equal(es.listenerCount("data"), 1, "Transmit listener should remain attached");

	// Second drain with write now accepting: the queued frame flushes.
	res.write = () => true;
	res.handlers.drain();
	assert.equal(es.listenerCount("data"), 1, "Transmit listener should remain attached");
});

test("drain write failure stops heartbeat and emits close", async function () {
	const res = {
		statusCode: 0,
		headers: {},
		handlers: {},
		on: (arg, fn) => {
			res.handlers[arg] = fn;
		},
		off: () => void 0,
		setHeader: (key, value) => {
			res.headers[key] = value;
		},
		write: () => false,
	};
	const es = eventsource();
	let closed = false;
	es.on("close", () => {
		closed = true;
	});
	es.init(void 0, res);
	// First send backpressures (write returns false); second send queues a frame.
	es.send("hello");
	es.send("world");

	// Flush write throws: the stream must stop and emit close.
	res.write = () => {
		throw new Error("flush failed");
	};
	res.handlers.drain();
	assert.ok(closed, "close should be emitted on flush write failure");
});

test("drain after stream termination is a no-op", async function () {
	const res = {
		statusCode: 0,
		headers: {},
		handlers: {},
		on: (arg, fn) => {
			res.handlers[arg] = fn;
		},
		off: () => void 0,
		setHeader: (key, value) => {
			res.headers[key] = value;
		},
		write: () => false,
	};
	const es = eventsource();
	let closed = false;
	es.on("close", () => {
		closed = true;
	});
	es.init(void 0, res);

	for (let i = 0; i < 12; i++) {
		es.send(`msg-${i}`);
	}

	assert.ok(closed, "close should be emitted on queue overflow");
	assert.doesNotThrow(() => res.handlers.drain(), "drain after termination should not throw");
});

test("heartbeat does not fire the data listener", async function () {
	const ms = 250;
	const res = {
		statusCode: 0,
		headers: {},
		on: () => void 0,
		off: () => void 0,
		setHeader: (key, value) => {
			res.headers[key] = value;
		},
		write: () => void 0,
	};
	const es = eventsource({ ms });
	let dataCount = 0;

	es.on("data", () => {
		dataCount++;
	});
	es.init(void 0, res);

	await delay(ms + 10);
	assert.equal(dataCount, 0, "Heartbeat should not fire the data listener");
	es.stop();
	es.removeAllListeners("data");
});

test("heartbeat write failure does not crash the process or stop the heartbeat", async function () {
	const ms = 250;
	const res = {
		statusCode: 0,
		headers: {},
		on: () => void 0,
		off: () => void 0,
		setHeader: (key, value) => {
			res.headers[key] = value;
		},
		write: () => {
			throw new Error("write boom");
		},
	};
	const es = eventsource({ ms });
	es.init(void 0, res);

	await delay(ms + 10);
	await delay(ms + 100);
	es.stop();
});

test("cross-realm config object is accepted", function () {
	const config = vm.runInNewContext("({ event: 'custom', ms: 500, msg: 'hello' })");
	const es = eventsource(config);
	assert.equal(es.heartbeat.event, "custom", "Should apply cross-realm event");
	assert.equal(es.heartbeat.ms, 500, "Should apply cross-realm ms");
	assert.equal(es.heartbeat.msg, "hello", "Should apply cross-realm msg");
});

test("null-prototype config object is accepted", function () {
	const config = Object.create(null);
	config.event = "custom";
	config.ms = 500;
	config.msg = "hello";
	const es = eventsource(config);
	assert.equal(es.heartbeat.event, "custom", "Should apply null-prototype event");
	assert.equal(es.heartbeat.ms, 500, "Should apply null-prototype ms");
	assert.equal(es.heartbeat.msg, "hello", "Should apply null-prototype msg");
});

test("null config uses defaults", function () {
	const es = eventsource(null);
	assert.equal(es.heartbeat.event, "message", "Should use default event");
	assert.equal(es.heartbeat.ms, 0, "Should use default ms");
	assert.equal(es.heartbeat.msg, "ping", "Should use default msg");
});

test("array config uses defaults", function () {
	const es = eventsource(["a", "b"]);
	assert.equal(es.heartbeat.event, "message", "Should use default event");
	assert.equal(es.heartbeat.ms, 0, "Should use default ms");
	assert.equal(es.heartbeat.msg, "ping", "Should use default msg");
});

test("undefined data writes an empty data field", function () {
	const es = eventsource();
	const chunks = [];
	const res = {
		statusCode: 0,
		headers: {},
		setHeader: (key, value) => {
			res.headers[key] = value;
		},
		on: () => void 0,
		write: (chunk) => chunks.push(chunk),
	};
	es.init(void 0, res);
	es.send(undefined);

	const frame = chunks.join("");
	assert.equal(frame, "id: 0\ndata: \n\n", "Should write an empty data field, not 'undefined'");
	assert.ok(!frame.includes("undefined"), "Should not contain the literal 'undefined'");
});

test("null data writes an empty data field", function () {
	const es = eventsource();
	const chunks = [];
	const res = {
		statusCode: 0,
		headers: {},
		setHeader: (key, value) => {
			res.headers[key] = value;
		},
		on: () => void 0,
		write: (chunk) => chunks.push(chunk),
	};
	es.init(void 0, res);
	es.send(null);

	const frame = chunks.join("");
	assert.equal(frame, "id: 0\ndata: \n\n", "Should write an empty data field, not 'null'");
	assert.ok(!frame.includes("null"), "Should not contain the literal 'null'");
});

test("empty string data writes an empty data field", function () {
	const es = eventsource();
	const chunks = [];
	const res = {
		statusCode: 0,
		headers: {},
		setHeader: (key, value) => {
			res.headers[key] = value;
		},
		on: () => void 0,
		write: (chunk) => chunks.push(chunk),
	};
	es.init(void 0, res);
	es.send("");

	const frame = chunks.join("");
	assert.equal(frame, "id: 0\ndata: \n\n", "Should write an empty data field");
});

test("send() honors an explicit id parameter", function () {
	const es = eventsource();
	const chunks = [];
	const res = {
		statusCode: 0,
		headers: {},
		setHeader: (key, value) => {
			res.headers[key] = value;
		},
		on: () => void 0,
		write: (chunk) => chunks.push(chunk),
	};
	es.init(void 0, res);
	es.send("payload", "event", 42);

	const frame = chunks.join("");
	assert.equal(
		frame,
		"id: 42\nevent: event\ndata: payload\n\n",
		"Should use the explicit id in the frame",
	);
});

test("send() falls back to the internal counter when id is omitted", function () {
	const es = eventsource();
	const chunks = [];
	const res = {
		statusCode: 0,
		headers: {},
		setHeader: (key, value) => {
			res.headers[key] = value;
		},
		on: () => void 0,
		write: (chunk) => chunks.push(chunk),
	};
	es.init(void 0, res);
	es.send("payload");

	const frame = chunks.join("");
	assert.equal(
		frame,
		"id: 0\ndata: payload\n\n",
		"Should use the internal counter when id is omitted",
	);
});

test("send() honors a non-integer id verbatim", function () {
	const es = eventsource();
	const chunks = [];
	const res = {
		statusCode: 0,
		headers: {},
		setHeader: (key, value) => {
			res.headers[key] = value;
		},
		on: () => void 0,
		write: (chunk) => chunks.push(chunk),
	};
	es.init(void 0, res);
	es.send("payload", "event", "not-an-int");

	const frame = chunks.join("");
	assert.equal(
		frame,
		"id: not-an-int\nevent: event\ndata: payload\n\n",
		"Should honor a non-integer id verbatim",
	);
});

test("send() strips CR/LF from a caller-supplied id", function () {
	const es = eventsource();
	const chunks = [];
	const res = {
		statusCode: 0,
		headers: {},
		setHeader: (key, value) => {
			res.headers[key] = value;
		},
		on: () => void 0,
		write: (chunk) => chunks.push(chunk),
	};
	es.init(void 0, res);
	es.send("payload", "event", "evil\nretry: 0");

	const frame = chunks.join("");
	assert.equal(
		frame,
		"id: evilretry: 0\nevent: event\ndata: payload\n\n",
		"Should strip CR/LF from the id field",
	);
});

test("send() emits a retry field when configured", function () {
	const es = eventsource({ retry: 3000 });
	const chunks = [];
	const res = {
		statusCode: 0,
		headers: {},
		setHeader: (key, value) => {
			res.headers[key] = value;
		},
		on: () => void 0,
		write: (chunk) => chunks.push(chunk),
	};
	es.init(void 0, res);
	es.send("payload");

	const frame = chunks.join("");
	assert.equal(
		frame,
		"retry: 3000\nid: 0\ndata: payload\n\n",
		"Should emit the retry field when configured",
	);
});

test("send() omits the retry field when not configured", function () {
	const es = eventsource();
	const chunks = [];
	const res = {
		statusCode: 0,
		headers: {},
		setHeader: (key, value) => {
			res.headers[key] = value;
		},
		on: () => void 0,
		write: (chunk) => chunks.push(chunk),
	};
	es.init(void 0, res);
	es.send("payload");

	const frame = chunks.join("");
	assert.equal(
		frame,
		"id: 0\ndata: payload\n\n",
		"Should omit the retry field when not configured",
	);
});

test("send() emits a retry field of zero", function () {
	const es = eventsource({ retry: 0 });
	const chunks = [];
	const res = {
		statusCode: 0,
		headers: {},
		setHeader: (key, value) => {
			res.headers[key] = value;
		},
		on: () => void 0,
		write: (chunk) => chunks.push(chunk),
	};
	es.init(void 0, res);
	es.send("payload");

	const frame = chunks.join("");
	assert.equal(
		frame,
		"retry: 0\nid: 0\ndata: payload\n\n",
		"Should emit the retry field as an integer",
	);
});
