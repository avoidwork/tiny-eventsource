/**
 * SSE protocol constants and defaults.
 *
 * @module constants
 */

/** The `data` event name used for message transmission. */
export const DATA = "data";

/** Empty string sentinel. */
export const EMPTY = "";

/** SSE `id:` field template. */
export const ID_MSG = "id: %ID\n";

/** Token replaced within {@link ID_MSG}. */
export const ID_TOKEN = "%ID";

/** SSE `retry:` field template. */
export const RETRY_MSG = "retry: %RETRY\n";

/** Token replaced within {@link RETRY_MSG}. */
export const RETRY_TOKEN = "%RETRY";

/** SSE `event:` field template. */
export const EVENT_MSG = "event: %EVENT\n";

/** Token replaced within {@link EVENT_MSG}. */
export const EVENT_TOKEN = "%EVENT";

/** SSE `data:` field template (one line, no terminator). */
export const DATA_MSG = "data: %DATA";

/** Token replaced within {@link DATA_MSG}. */
export const DATA_TOKEN = "%DATA";

/** SSE comment field template (one line, no terminator). */
export const COMMENT_MSG = ": %MSG\n";

/** Token replaced within {@link COMMENT_MSG}. */
export const COMMENT_TOKEN = "%MSG";

/** Line terminator for SSE fields. */
export const LF = "\n";

/** Blank line terminating an SSE event (follows the last data field's LF). */
export const EVENT_END = "\n";

/** Regex matching CR, LF, and CRLF line boundaries. */
export const LINE_BREAK = /\r\n|\r|\n/;

/** Regex matching CR and LF characters for stripping. */
export const CR_LF = /[\r\n]/g;

/** The `string` primitive type name. */
export const STRING = "string";

/** The `object` primitive type name. */
export const OBJECT = "object";

/** Default event name for heartbeat/ping messages. */
export const MESSAGE = "message";

/** The `number` primitive type name. */
export const NUMBER = "number";

/** Default heartbeat message. */
export const PING = "ping";

/** Integer `-1` sentinel. */
export const INT_NEG_1 = -1;

/** Integer `0` sentinel. */
export const INT_0 = 0;

/** Integer `2` sentinel. */
export const INT_2 = 2;

/** Integer `200` sentinel. */
export const INT_200 = 200;

/** HTTP `content-type` header name. */
export const CONTENT_TYPE = "content-type";

/** SSE media type. */
export const TEXT_EVENT_STREAM = "text/event-stream";

/** HTTP `cache-control` header name. */
export const CACHE_CONTROL = "cache-control";

/** Cache-control value for SSE responses. */
export const NO_STORE_MAX_AGE_0 = "no-store, max-age=0";

/** HTTP `connection` header name. */
export const CONNECTION = "connection";

/** HTTP keep-alive connection value. */
export const KEEP_ALIVE = "keep-alive";

/** HTTP `x-accel-buffering` header name. */
export const X_ACCEL_BUFFERING = "x-accel-buffering";

/** Value disabling reverse-proxy buffering for SSE responses. */
export const NO = "no";

/** The `close` event name. */
export const CLOSE = "close";

/** The `drain` event name. */
export const DRAIN = "drain";

/** Maximum number of pending frames buffered under backpressure before the stream terminates. */
export const BACKPRESSURE_QUEUE_MAX = 10;

/** Finite cap on the number of listeners before Node emits a MaxListenersExceededWarning. */
export const MAX_LISTENERS = 20;
