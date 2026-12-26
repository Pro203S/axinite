import { setTimeout as sleep } from "node:timers/promises";
import type { GAT_AuthenticatePayload, GAT_ControlEvents, GAT_DispatchPayload, GAT_ReadyData, GAT_ReceiveEvents } from "../api/gateway.js";
import AxiniteError from "../errors/AxiniteError.js";
import AxiniteGatewayError from "../errors/AxiniteGatewayError.js";
import type EventEmitter from "../lib/eventEmitter.js";
import ws, { encodeGatewayPayload } from "./socket.js";

const fatalCloseCodes = new Set([4004, 4010, 4011, 4012, 4013, 4014]);
const invalidSessionCloseCodes = new Set([1000, 1001, 4003, 4007, 4009]);
const helloTimeout = 30_000;
const sendWindow = 60_000;
const sendLimit = 120;

type ShardInfo = [id: number, count: number];
type Identify = (open: () => Promise<boolean>) => Promise<boolean>;
type OutboundPayload = { data: string; onDone?: (sent: boolean) => void };
type ConnectionClose = { code: number; reason: string; reconnectImmediately?: boolean };

function nextSendAt(sentAt: number[], limit: number, now: number): number {
    while (sentAt[0] !== undefined && sentAt[0] + sendWindow <= now) sentAt.shift();
    return sentAt.length >= limit ? sentAt[0]! + sendWindow : now;
}

export default class Shard {
    private _closeSocket?: (code: number, reason: string) => void;
    private _send?: (data: OutboundPayload) => void;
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
        private readonly _onFailure: (error: unknown) => void,
        private readonly _controlEvents?: EventEmitter<GAT_ControlEvents>) { }

    connect(): Promise<void> {
        const started = Promise.withResolvers<void>();
        let startedConnection = false;
        void this.run(() => {
            startedConnection = true;
            started.resolve();
        }).catch(cause => {
            if (this._signal.aborted) {
                started.reject(this._signal.reason);
                return;
            }
            const error = cause instanceof AxiniteError ? cause : new AxiniteGatewayError("Discord Gateway connection failed.", { cause });
            started.reject(error);
            this._onFailure(error);
            if (startedConnection) console.error(error);
        });
        return started.promise;
    }

    disconnect(): void {
        this._closeSocket?.(1000, "Logged out");
    }

    send(data: string, onDone?: (sent: boolean) => void): void {
        if (this._send) this._send({ data, onDone });
        else onDone?.(false);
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
            const closed = Promise.withResolvers<ConnectionClose>();
            const { _session: session, _sequence: sequence } = this;
            const canResume = session !== undefined && sequence !== null;
            const sent = canResume
                ? await this.open(session.resume_gateway_url, { op: 6, d: { token: this._token, session_id: session.session_id, seq: sequence } }, closed.resolve)
                : await this._identify(() => this.open(this._url, identify, closed.resolve));
            if (sent) onAuthSent();

            const { code, reason, reconnectImmediately } = await closed.promise;
            this._signal.throwIfAborted();
            if (fatalCloseCodes.has(code)) throw new AxiniteGatewayError(code, { detail: `Shard ${this._shard[0]}${reason ? `: ${reason}` : ""}` });
            if (invalidSessionCloseCodes.has(code) || (canResume && !sent && !reconnectImmediately)) this.clearSession();

            if (!reconnectImmediately) await sleep(1_000 + Math.random() * 4_000, undefined, { signal: this._signal });
        }
    }

    private async open(baseUrl: string, authentication: GAT_AuthenticatePayload, onClose: (event: ConnectionClose) => void): Promise<boolean> {
        this._signal.throwIfAborted();
        const authPayload = encodeGatewayPayload(authentication);
        const url = new URL(baseUrl);
        url.searchParams.set("v", String(this._version));
        url.searchParams.set("encoding", "json");

        const socket = new ws(url.href);
        const authSent = Promise.withResolvers<boolean>();
        const pending: OutboundPayload[] = [];
        const sentAt: number[] = [];
        const regularSentAt: number[] = [];
        let regularLimit = sendLimit;
        let sendTimer: NodeJS.Timeout | undefined;
        let heartbeatTimer: NodeJS.Timeout | undefined;
        let awaitingHeartbeatAck = false;
        let helloReceived = false;

        const close = (code: number, reason: string, { remote, reconnectImmediately }: { remote?: boolean; reconnectImmediately?: boolean } = {}) => {
            if (this._closeSocket !== close) return;
            this._closeSocket = undefined;
            this._send = undefined;
            clearTimeout(helloTimer);
            clearTimeout(heartbeatTimer);
            clearTimeout(sendTimer);
            for (const data of pending) data.onDone?.(false);
            pending.length = 0;
            if (!remote) socket.disconnect(code);
            authSent.resolve(false);
            onClose({ code, reason, reconnectImmediately });
        };

        const send = (data: string, now = performance.now()): boolean => {
            if (nextSendAt(sentAt, sendLimit, now) > now || !socket.send(data)) return false;
            sentAt.push(now);
            return true;
        };

        const flush = () => {
            sendTimer = undefined;
            let sent = 0;
            for (const data of pending) {
                const now = performance.now();
                const readyAt = Math.max(nextSendAt(sentAt, sendLimit, now), nextSendAt(regularSentAt, regularLimit, now));
                if (readyAt > now) {
                    sendTimer = setTimeout(flush, Math.ceil(readyAt - now));
                    break;
                }
                if (!send(data.data, now)) break;
                regularSentAt.push(now);
                sent++;
                data.onDone?.(true);
            }
            pending.splice(0, sent);
        };

        const enqueue = (data: OutboundPayload) => {
            pending.push(data);
            if (sendTimer === undefined) flush();
        };

        const sendHeartbeat = (): boolean => {
            awaitingHeartbeatAck = send(encodeGatewayPayload({ op: 1, d: this._sequence }));
            if (!awaitingHeartbeatAck) close(4000, "Could not send Gateway heartbeat");
            return awaitingHeartbeatAck;
        };

        const heartbeat = (interval: number) => {
            if (awaitingHeartbeatAck) {
                close(4000, "Heartbeat was not acknowledged");
                return;
            }
            if (sendHeartbeat()) heartbeatTimer = setTimeout(() => heartbeat(interval), interval);
        };

        const helloTimer = setTimeout(() => close(4000, "Gateway did not send Hello"), helloTimeout);
        this._closeSocket = close;
        socket.on("close", (code, reason) => close(code, reason, { remote: true }));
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
                    if (payload.t === "READY" || payload.t === "RESUMED") this._send = enqueue;
                    this._dispatch(payload);
                    break;
                case 1:
                    sendHeartbeat();
                    this._controlEvents?.emit("HEARTBEAT", null);
                    break;
                case 7:
                    close(4000, "Reconnect requested", { reconnectImmediately: true });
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
                    if (!Number.isFinite(interval) || interval <= 0 || !send(authPayload)) {
                        close(4000, "Gateway handshake failed");
                        return;
                    }
                    helloReceived = true;
                    // Reserve room for scheduled heartbeats, an immediate request, and authentication.
                    regularLimit = Math.max(1, sendLimit - Math.ceil(sendWindow / interval) - 2);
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
        } catch (cause) {
            close(4000, "Gateway connection failed");
            if (cause instanceof AxiniteError) throw cause;
            throw new AxiniteGatewayError("Discord Gateway connection failed.", { cause });
        }
        return authSent.promise;
    }

    private clearSession(): void {
        this._session = undefined;
        this._sequence = null;
    }
}
