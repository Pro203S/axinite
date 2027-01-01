import { setTimeout as sleep } from "node:timers/promises";
import { getRest, getScopedRest, runWithRest, type default as REST } from "../api/REST.js";
import type { GAT_ControlEvents, GAT_DispatchEvents, GAT_DispatchPayload, GAT_SendEvents, GET_GatewayBot } from "./types.js";
import AxiniteGatewayError from "../errors/AxiniteGatewayError.js";
import AxiniteRESTError from "../errors/AxiniteRESTError.js";
import AxiniteTypeError from "../errors/AxiniteTypeError.js";
import EventEmitter from "../lib/eventEmitter.js";
import { globals } from "../lib/global.js";
import Shard from "./shard.js";
import { encodeGatewayPayload } from "./socket.js";

const identifyInterval = 5_000;
const guildMembersInterval = 30_000;

function setGuildMemberCooldown(key: string, delay: number): void {
    const { guildMemberCooldowns } = globals;
    const retryAt = performance.now() + delay;
    const current = guildMemberCooldowns.get(key);
    if (current && current.retryAt >= retryAt) return;

    clearTimeout(current?.timer);
    const timer = setTimeout(() => guildMemberCooldowns.delete(key), Math.ceil(delay)).unref();
    guildMemberCooldowns.set(key, { retryAt, timer });
}

export function setGateway(gateway: Gateway): void {
    gateway.signal.throwIfAborted();
    const rest = getRest();
    const { gateways } = globals;
    gateways.delete(rest);
    gateways.set(rest, gateway);
    gateway.signal.addEventListener("abort", () => {
        if (gateways.get(rest) === gateway) gateways.delete(rest);
    }, { once: true });
}

export function getGateway(rest = getScopedRest()): Gateway {
    const { gateways } = globals;
    const gateway = rest ? gateways.get(rest) : Array.from(gateways.values()).at(-1);
    if (!gateway || gateway.signal.aborted) throw new AxiniteGatewayError("Gateway is not connected.");
    return gateway;
}

export default class Gateway {
    private readonly _rest = getRest();
    private readonly _controller = new AbortController();
    private readonly _dispatch = new EventEmitter<GAT_DispatchEvents>();
    private readonly _shards: Shard[] = [];
    private readonly _pendingIdentifies = new Set<Promise<boolean>>();
    private _presence?: string;
    private _totalShards = 0;
    private _remainingStarts = 0;
    private _resetAt = 0;
    private _refresh?: Promise<GET_GatewayBot | void>;

    constructor(private readonly _intents: number, private readonly _identifyBuckets: Map<number, Promise<number>>, private readonly _shardCount: number | "auto" = "auto", private readonly _version = 10) { }

    get signal(): AbortSignal {
        return this._controller.signal;
    }

    onDispatch<K extends keyof GAT_DispatchEvents>(eventName: K, handler: (...args: GAT_DispatchEvents[K]) => void): void {
        this._dispatch.addListener(eventName, handler);
    }

    offDispatch<K extends keyof GAT_DispatchEvents>(eventName: K, handler: (...args: GAT_DispatchEvents[K]) => void): void {
        this._dispatch.removeListener(eventName, handler);
    }

    send(data: GAT_SendEvents): void {
        const { op, d } = data;
        if (op === 2 || op === 6) {
            throw new AxiniteGatewayError("Discord Gateway manages Identify and Resume during connection setup.");
        }
        if (op === 3) {
            this._presence = encodeGatewayPayload(data);
            for (const shard of this._shards) shard.send(this._presence);
            return;
        }
        if (this._totalShards === 0) return;

        const count = BigInt(this._totalShards);
        const shardId = (guildId: string) => Number((BigInt(guildId) >> 22n) % count);
        switch (op) {
            case 4:
                this._shards[shardId(d.guild_id)]?.send(encodeGatewayPayload({ ...data, d: { ...d, channel_id: d.channel_id ?? null } }));
                break;
            case 8: {
                const shard = this._shards[shardId(d.guild_id)];
                if (!shard) break;
                const payload = encodeGatewayPayload(data);
                if (d.query === "" && d.limit === 0 && d.user_ids === undefined) {
                    this.sendFullGuildMemberRequest(shard, d.guild_id, payload);
                } else {
                    shard.send(payload);
                }
                break;
            }
            case 31: {
                const grouped = Map.groupBy(d.guild_ids, shardId);
                const payloads = Array.from(grouped, ([id, guildIds]) => ({ id, payload: encodeGatewayPayload({ ...data, d: { ...d, guild_ids: guildIds } }) }));
                for (const { id, payload } of payloads) this._shards[id]?.send(payload);
                break;
            }
            case 43:
                this._shards[shardId(d.guild_id)]?.send(encodeGatewayPayload({ ...data, d: { guild_id: d.guild_id, fields: d.fields } }));
                break;
        }
    }

    private sendFullGuildMemberRequest(shard: Shard, guildId: string, payload: string): void {
        const { guildMemberCooldowns, queuedGuildMemberRequests } = globals;
        const key = `${this._rest.applicationId}:${guildId}`;
        if (queuedGuildMemberRequests.has(key)) throw new AxiniteGatewayError(`A full Discord Gateway member request for guild ${guildId} is already queued.`);

        const remaining = (guildMemberCooldowns.get(key)?.retryAt ?? 0) - performance.now();
        if (remaining > 0) throw new AxiniteGatewayError(`Discord Gateway full member request for guild ${guildId} is rate limited. Retry after ${Math.ceil(remaining / 1000)} seconds.`);

        queuedGuildMemberRequests.add(key);
        shard.send(payload, sent => {
            queuedGuildMemberRequests.delete(key);
            if (sent) setGuildMemberCooldown(key, guildMembersInterval);
        });
    }

    async waitFor<K extends keyof GAT_DispatchEvents>(eventName: K, timeout?: number): Promise<GAT_DispatchEvents[K][0]> {
        const signal = this._controller.signal;
        signal.throwIfAborted();
        if (timeout !== undefined && (!Number.isFinite(timeout) || timeout < 0 || timeout > 2_147_483_647)) {
            throw new AxiniteTypeError("Dispatch timeout must be between 0 and 2147483647 milliseconds.");
        }

        return new Promise((resolve, reject) => {
            let timer: NodeJS.Timeout | undefined;
            const cleanup = () => {
                this.offDispatch(eventName, onDispatch);
                signal.removeEventListener("abort", onAbort);
                clearTimeout(timer);
            };
            const onDispatch = (...[data]: GAT_DispatchEvents[K]) => {
                cleanup();
                resolve(data);
            };
            const onAbort = () => {
                cleanup();
                reject(signal.reason);
            };

            this.onDispatch(eventName, onDispatch);
            signal.addEventListener("abort", onAbort, { once: true });
            if (timeout !== undefined) {
                timer = setTimeout(() => {
                    cleanup();
                    reject(new AxiniteGatewayError(`Timed out waiting for Discord Gateway dispatch ${eventName}.`));
                }, timeout);
            }
        });
    }

    async connect(onDispatch?: (event: GAT_DispatchPayload) => void, controlEvents?: EventEmitter<GAT_ControlEvents>): Promise<void> {
        if (this._shardCount !== "auto" && (!Number.isSafeInteger(this._shardCount) || this._shardCount < 1)) {
            throw new AxiniteTypeError("Discord shard count must be a positive integer or 'auto'.");
        }

        const { url, shards, session_start_limit: limits } = await this.fetchGatewayInfo();
        const count = this._shardCount === "auto" ? shards : this._shardCount;
        if (count > this._remainingStarts) {
            throw new AxiniteGatewayError(`Discord Gateway requires ${count} session starts, but only ${this._remainingStarts} remain. The limit resets in ${limits.reset_after} ms.`);
        }

        const signal = this._controller.signal;
        signal.throwIfAborted();
        this._totalShards = count;
        const dispatch = (event: GAT_DispatchPayload) => runWithRest(this._rest, () => {
            if (event.t === "RATE_LIMITED" && event.d.opcode === 8) {
                const delay = event.d.retry_after * 1000;
                if (delay > 0 && delay <= 2_147_483_647) setGuildMemberCooldown(`${this._rest.applicationId}:${event.d.meta.guild_id}`, delay);
            }
            // The Dispatch payload pairs the event name with its data.
            const args = [event.d] as GAT_DispatchEvents[typeof event.t];
            this._dispatch.emit(event.t, ...args);
            onDispatch?.(event);
        });
        const fail = (error: unknown) => this.disconnect(error);
        for (let firstId = 0; firstId < count; firstId += limits.max_concurrency) {
            signal.throwIfAborted();
            const batch: Shard[] = [];
            for (let id = firstId; id < Math.min(firstId + limits.max_concurrency, count); id++) {
                const identify = (open: () => Promise<boolean>) => this.queueIdentify(id % limits.max_concurrency, open);
                const shard = new Shard([id, count], url, this._version, this._intents, this._rest.token, signal, identify, event => {
                    if (this._presence && (event.t === "READY" || event.t === "RESUMED")) shard.send(this._presence);
                    dispatch(event);
                }, fail, controlEvents);
                batch.push(shard);
            }
            this._shards.push(...batch);
            await Promise.all(batch.map(shard => shard.connect()));
        }
        signal.throwIfAborted();
    }

    disconnect(reason: unknown = new AxiniteGatewayError("Discord Gateway was disconnected.")): void {
        this._controller.abort(reason);
        this._dispatch.removeAllListeners();
        for (const shard of this._shards) shard.disconnect();
        this._shards.length = 0;
        this._totalShards = 0;
        this._presence = undefined;
    }

    private async fetchGatewayInfo(): Promise<GET_GatewayBot> {
        const signal = this._controller.signal;
        const gateway = await this._rest.get<GET_GatewayBot>("/gateway/bot", { doNotCache: true, signal });
        signal.throwIfAborted();

        const limits = gateway?.session_start_limit;
        if (typeof gateway?.url !== "string" || !Number.isSafeInteger(gateway.shards) || gateway.shards < 1 || !limits ||
            !Number.isSafeInteger(limits.max_concurrency) || limits.max_concurrency < 1 ||
            !Number.isSafeInteger(limits.remaining) || limits.remaining < 0 || !Number.isFinite(limits.reset_after) || limits.reset_after < 0) {
            throw new AxiniteRESTError({ message: "Discord did not return valid Gateway Bot information." }, undefined, undefined, undefined, "GET");
        }

        this._remainingStarts = limits.remaining;
        this._resetAt = performance.now() + Math.max(1_000, limits.reset_after);
        return gateway;
    }

    private queueIdentify(bucket: number, open: () => Promise<boolean>): Promise<boolean> {
        const previous = this._identifyBuckets.get(bucket) ?? Promise.resolve(0);
        const start = previous.then(async readyAt => {
            const signal = this._controller.signal;
            const delay = Math.ceil(readyAt - performance.now());
            if (delay > 0) await sleep(delay, undefined, { signal });
            return this.startSession(open);
        });
        this._identifyBuckets.set(bucket, start.then(sent => sent ? performance.now() + identifyInterval : previous, () => previous));
        return start;
    }

    private async startSession(open: () => Promise<boolean>): Promise<boolean> {
        const signal = this._controller.signal;
        while (this._remainingStarts === 0) {
            signal.throwIfAborted();
            if (this._pendingIdentifies.size > 0) {
                await Promise.race(this._pendingIdentifies).catch(() => {});
                continue;
            }

            const delay = Math.ceil(this._resetAt - performance.now());
            if (delay > 0) {
                await sleep(delay, undefined, { signal });
                continue;
            }

            this._refresh ??= this.fetchGatewayInfo().catch(() => {
                signal.throwIfAborted();
                this._resetAt = performance.now() + identifyInterval;
            }).finally(() => { this._refresh = undefined; });
            await this._refresh;
        }

        signal.throwIfAborted();
        this._remainingStarts--;
        const attempt = open();
        this._pendingIdentifies.add(attempt);
        let sent = false;
        try {
            sent = await attempt;
            return sent;
        } finally {
            this._pendingIdentifies.delete(attempt);
            if (!sent) this._remainingStarts++;
        }
    }
}
