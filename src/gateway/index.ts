import { setTimeout as sleep } from "node:timers/promises";
import type REST from "../api/REST";
import type { GET_GatewayBot } from "../api/gateway";
import Shard from "./shard";

const identifyInterval = 5_000;

export default class Gateway {
    private readonly _controller = new AbortController();
    private readonly _shards: Shard[] = [];
    private readonly _pendingIdentifies = new Set<Promise<boolean>>();
    private _remainingStarts = 0;
    private _resetAt = 0;
    private _refresh?: Promise<GET_GatewayBot | void>;

    constructor(private readonly _rest: REST, private readonly _intents: number, private readonly _identifyBuckets: Map<number, Promise<number>>, private readonly _shardCount: number | "auto" = "auto", private readonly _version = 10) { }

    async connect(): Promise<void> {
        if (this._shardCount !== "auto" && (!Number.isSafeInteger(this._shardCount) || this._shardCount < 1)) {
            throw new RangeError("Discord shard count must be a positive integer or 'auto'.");
        }

        const { url, shards, session_start_limit: limits } = await this.getGateway();
        const count = this._shardCount === "auto" ? shards : this._shardCount;
        if (count > this._remainingStarts) {
            throw new Error(`Discord Gateway requires ${count} session starts, but only ${this._remainingStarts} remain. The limit resets in ${limits.reset_after} ms.`);
        }

        const signal = this._controller.signal;
        for (let firstId = 0; firstId < count; firstId += limits.max_concurrency) {
            signal.throwIfAborted();
            const batch: Shard[] = [];
            for (let id = firstId; id < Math.min(firstId + limits.max_concurrency, count); id++) {
                const identify = (open: () => Promise<boolean>) => this.queueIdentify(id % limits.max_concurrency, open);
                batch.push(new Shard([id, count], url, this._version, this._intents, this._rest.token, signal, identify));
            }
            this._shards.push(...batch);
            await Promise.all(batch.map(shard => shard.connect()));
        }
        signal.throwIfAborted();
    }

    disconnect(): void {
        this._controller.abort();
        for (const shard of this._shards) shard.disconnect();
        this._shards.length = 0;
    }

    private async getGateway(): Promise<GET_GatewayBot> {
        const signal = this._controller.signal;
        const gateway = await this._rest.get<GET_GatewayBot>("/gateway/bot", { doNotCache: true, signal });
        signal.throwIfAborted();

        const limits = gateway?.session_start_limit;
        if (typeof gateway?.url !== "string" || !Number.isSafeInteger(gateway.shards) || gateway.shards < 1 || !limits ||
            !Number.isSafeInteger(limits.max_concurrency) || limits.max_concurrency < 1 ||
            !Number.isSafeInteger(limits.remaining) || limits.remaining < 0 || !Number.isFinite(limits.reset_after) || limits.reset_after < 0) {
            throw new Error("Discord did not return valid Gateway Bot information.");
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

            this._refresh ??= this.getGateway().catch(() => {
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
