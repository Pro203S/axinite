import AxiniteTypeError from "../errors/AxiniteTypeError.js";
import { Buffer } from "node:buffer";
import EventEmitter from "../lib/eventEmitter.js";

const maxPayloadBytes = 4096;

export function encodeGatewayPayload(data: { op: number; d: unknown }): string {
    const payload = JSON.stringify(data);
    if (Buffer.byteLength(payload, "utf8") > maxPayloadBytes) {
        throw new AxiniteTypeError(`Discord Gateway opcode ${data.op} exceeds the ${maxPayloadBytes}-byte payload limit.`);
    }
    return payload;
}

type Events = {
    "open": [],
    "close": [number, string],
    "payload": [string],
    "error": [any]
};

export default class ws {
    private _emitter: EventEmitter<Events> = new EventEmitter();
    private _ws?: WebSocket;

    constructor(private url: string) { }

    on<K extends keyof Events>(eventName: K, handler: (...args: Events[K]) => any) {
        this._emitter.addListener(eventName, handler);
    }

    connect() {
        this._ws = new WebSocket(this.url);
        this._ws.addEventListener("open", () => this._emitter.emit("open"));
        this._ws.addEventListener("close", (ev) => this._emitter.emit("close", ev.code, ev.reason));
        this._ws.addEventListener("message", (ev) => this._emitter.emit("payload", ev.data));
        this._ws.addEventListener("error", (ev) => this._emitter.emit("error", ev));
    }

    disconnect(code: number) {
        if (!this._ws) return;
        this._ws.close(code);
        this._ws = undefined;
    }

    send(payload: string): boolean {
        if (this._ws?.readyState !== WebSocket.OPEN) return false;
        this._ws.send(payload);
        return true;
    }
}
