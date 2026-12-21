import EventEmitter from "@/lib/eventEmitter";

type Events = {
    "open": [],
    "close": [number, string],
    "payload": [string],
    "error": [any]
};

export default class ws {
    private _emitter: EventEmitter<Events> = new EventEmitter();
    private _ws?: WebSocket;

    constructor(
        private url: string,
        private headers?: Record<string, string>
    ) { }

    on<K extends keyof Events>(eventName: K, handler: (...args: Events[K]) => any) {
        this._emitter.addListener(eventName, handler);
    }

    connect() {
        this._ws = new WebSocket(this.url, { "headers": this.headers });
        this._ws.addEventListener("open", () => this._emitter.emit("open"));
        this._ws.addEventListener("close", (ev) => this._emitter.emit("close", ev.code, ev.reason));
        this._ws.addEventListener("message", (ev) => this._emitter.emit("payload", ev.data));
        this._ws.addEventListener("error", (ev) => this._emitter.emit("error", ev));
    }

    disconnect() {
        if (!this._ws) return;
        this._ws.close();
        this._ws = undefined;
    }

    send(data: any) {
        if (!this._ws) return;
        this._ws.send(JSON.stringify(data));
    }
}