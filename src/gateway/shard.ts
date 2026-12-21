import { setTimeout as sleep } from "node:timers/promises";
import type { GAT_AuthenticatePayload, GAT_ControlEvents, GAT_DispatchPayload, GAT_ReadyData, GAT_ReceiveEvents } from "../api/gateway.js";
import type EventEmitter from "../lib/eventEmitter.js";
import ws from "./socket";

const fatalCloseCodes = new Set([4004, 4010, 4011, 4012, 4013, 4014]);
const invalidSessionCloseCodes = new Set([1000, 1001, 4003, 4007, 4009]);
const helloTimeout = 30_000;

type ShardInfo = [id: number, count: number];
type Identify = (open: () => Promise<boolean>) => Promise<boolean>;

export default class Shard {
    private _closeSocket?: (code: number, reason: string) => void;
    private _readySocket?: ws;
    private _session?: GAT_ReadyData;
    private _sequence: number | null = null;

    constructor(
        private readonly _shard: ShardInfo,
        private readonly _url: string,
        private readonly _version: number,
        private readonly _intents: number,
        private readonly _token: string,
        private readonly _signal: AbortSignal,
        private readonly _identify: Identify,
        private readonly _dispatch: (event: GAT_DispatchPayload) => void,
        private readonly _controlEvents?: EventEmitter<GAT_ControlEvents>) { }

    connect(): Promise<void> {
        const started = Promise.withResolvers<void>();
        let startedConnection = false;
        void this.run(() => {
            startedConnection = true;
            started.resolve();
        }).catch(error => {
            started.reject(error);
            if (startedConnection && !this._signal.aborted) console.error(error);
        });
        return started.promise;
    }

    disconnect(): void {
        this._closeSocket?.(1000, "Logged out");
    }

    send(data: { op: number; d: unknown }): void {
        this._readySocket?.send(data);
    }

    private async run(onAuthSent: () => void): Promise<void> {
        const identify: GAT_AuthenticatePayload = {
            op: 2,
            d: {
                token: this._token,
                intents: this._intents,
                properties: { os: process.platform, browser: "axinite", device: "axinite" },
                shard: this._shard
            }
        };

        for (;;) {
            this._signal.throwIfAborted();
            const closed = Promise.withResolvers<{ code: number; reason: string }>();
            const { _session: session, _sequence: sequence } = this;
            const canResume = session !== undefined && sequence !== null;
            const sent = canResume
                ? await this.open(session.resume_gateway_url, { op: 6, d: { token: this._token, session_id: session.session_id, seq: sequence } }, closed.resolve)
                : await this._identify(() => this.open(this._url, identify, closed.resolve));
            if (sent) onAuthSent();

            const { code, reason } = await closed.promise;
            this._signal.throwIfAborted();
            if (fatalCloseCodes.has(code)) throw new Error(`Discord Gateway shard ${this._shard[0]} closed with code ${code}${reason ? ` (${reason})` : ""}.`);
            if (invalidSessionCloseCodes.has(code) || (canResume && !sent)) this.clearSession();

            await sleep(1_000 + Math.random() * 4_000, undefined, { signal: this._signal });
        }
    }

    private async open(baseUrl: string, authentication: GAT_AuthenticatePayload, onClose: (event: { code: number; reason: string }) => void): Promise<boolean> {
        this._signal.throwIfAborted();
        const url = new URL(baseUrl);
        url.searchParams.set("v", String(this._version));
        url.searchParams.set("encoding", "json");

        const socket = new ws(url.href);
        const authSent = Promise.withResolvers<boolean>();
        let heartbeatTimer: NodeJS.Timeout | undefined;
        let awaitingHeartbeatAck = false;
        let helloReceived = false;

        const close = (code: number, reason: string, remote = false) => {
            if (this._closeSocket !== close) return;
            this._closeSocket = undefined;
            this._readySocket = undefined;
            clearTimeout(helloTimer);
            clearTimeout(heartbeatTimer);
            if (!remote) socket.disconnect(code);
            authSent.resolve(false);
            onClose({ code, reason });
        };

        const sendHeartbeat = () => {
            awaitingHeartbeatAck = socket.send({ op: 1, d: this._sequence });
        };

        const heartbeat = (interval: number) => {
            if (awaitingHeartbeatAck) {
                close(4000, "Heartbeat was not acknowledged");
                return;
            }
            sendHeartbeat();
            heartbeatTimer = setTimeout(() => heartbeat(interval), interval);
        };

        const helloTimer = setTimeout(() => close(4000, "Gateway did not send Hello"), helloTimeout);
        this._closeSocket = close;
        socket.on("close", (code, reason) => close(code, reason, true));
        socket.on("payload", raw => {
            if (this._closeSocket !== close) return;
            let payload: GAT_ReceiveEvents;
            try {
                payload = JSON.parse(raw) as GAT_ReceiveEvents;
            } catch {
                close(4000, "Invalid Gateway payload");
                return;
            }

            switch (payload?.op) {
                case 0:
                    this._sequence = payload.s;
                    if (payload.t === "READY") this._session = payload.d;
                    if (payload.t === "READY" || payload.t === "RESUMED") this._readySocket = socket;
                    this._dispatch(payload);
                    break;
                case 1:
                    sendHeartbeat();
                    this._controlEvents?.emit("HEARTBEAT", null);
                    break;
                case 7:
                    close(4000, "Reconnect requested");
                    this._controlEvents?.emit("RECONNECT", null);
                    break;
                case 9:
                    if (!payload.d) this.clearSession();
                    close(4000, "Invalid session");
                    this._controlEvents?.emit("INVALID_SESSION", payload.d);
                    break;
                case 10: {
                    if (helloReceived) return;
                    const interval = payload.d?.heartbeat_interval;
                    if (!Number.isFinite(interval) || interval <= 0 || !socket.send(authentication)) {
                        close(4000, "Gateway handshake failed");
                        return;
                    }
                    helloReceived = true;
                    clearTimeout(helloTimer);
                    heartbeatTimer = setTimeout(() => heartbeat(interval), Math.random() * interval);
                    authSent.resolve(true);
                    this._controlEvents?.emit("HELLO", payload.d);
                    break;
                }
                case 11:
                    awaitingHeartbeatAck = false;
                    this._controlEvents?.emit("HEARTBEAT_ACK", null);
                    break;
            }
        });

        try {
            socket.connect();
        } catch (error) {
            close(4000, "Gateway connection failed");
            throw error;
        }
        return authSent.promise;
    }

    private clearSession(): void {
        this._session = undefined;
        this._sequence = null;
    }
}
