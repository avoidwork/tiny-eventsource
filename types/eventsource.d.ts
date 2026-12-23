import { EventEmitter } from "node:events";

export interface EventSourceConfig {
    event?: string;
    ms?: number;
    msg?: string;
    retry?: number;
}

type NodeHttp = import('node:http');
type IncomingMessage = NodeHttp.IncomingMessage;
type ServerResponse = NodeHttp.ServerResponse<IncomingMessage>;
type EventSourceArg = string | EventSourceConfig;

export function eventsource(...args: EventSourceArg[]): EventSource;
export declare class EventSource extends EventEmitter {
    constructor(config?: EventSourceConfig | string, ...args: EventSourceArg[]);
    heartbeat: {
        event: string;
        ms: number;
        msg: string;
    };
    retry?: number;
    initial: EventSourceArg[];
    init(req: IncomingMessage | undefined, res: ServerResponse | undefined): this;
    send(data: unknown, event?: string, id?: number): this;
    stop(): this;
}
