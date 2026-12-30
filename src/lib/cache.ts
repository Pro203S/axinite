import AxiniteTypeError from "../errors/AxiniteTypeError.js";
import { globals } from "./global.js";

type Wrapper<V> = {
    data: V;
    timeout?: ReturnType<typeof setTimeout>;
    expiresAt?: number;
    ignoreMax: boolean;
};

type CacheSetOptions = {
    "ttl"?: number,
    "doNotExpire"?: boolean,
    "ignoreMax"?: boolean
};

const DEFAULT_TTL = 3600 * 1000;
const DEFAULT_MAX = 1000;
const MAX_TIMER_DELAY = 2_147_483_647;

export default class CacheStorage<K, V> {
    private readonly _map = new Map<K, Wrapper<V>>();
    private readonly _pending = new Map<K, Promise<V>>();
    private readonly _ttl: number;
    private readonly _max: number;
    private _count = 0;

    constructor(config: Partial<{ ttl: number; max: number }> = {}) {
        const { cacheTtl, cacheMax } = globals.config;
        this._ttl = config.ttl ?? cacheTtl ?? DEFAULT_TTL;
        this._max = config.max ?? cacheMax ?? DEFAULT_MAX;
        if (!Number.isFinite(this._ttl) || this._ttl < 0) throw new AxiniteTypeError("Cache TTL must be a finite non-negative number.");
        if (!Number.isSafeInteger(this._max) || this._max < 0) throw new AxiniteTypeError("Cache maximum must be a non-negative safe integer.");
    }

    private _removeLRU() {
        let oldest: [K, Wrapper<V>] | undefined;
        const now = performance.now();
        for (const item of this._map) {
            const [key, entry] = item;
            if (entry.ignoreMax) continue;
            oldest ??= item;
            if (entry.expiresAt !== undefined && entry.expiresAt <= now) {
                this.remove(key);
                return;
            }
        }
        if (oldest) this.remove(oldest[0]);
    }

    private _getEntry(key: K, touch = false): Wrapper<V> | undefined {
        const entry = this._map.get(key);
        if (entry?.expiresAt !== undefined && entry.expiresAt <= performance.now()) {
            this.remove(key);
            return undefined;
        }
        if (entry && touch) {
            this._map.delete(key);
            this._map.set(key, entry);
        }
        return entry;
    }

    get(key: K): V | undefined {
        return this._getEntry(key, true)?.data;
    }

    getOrLoad(key: K, load: () => Promise<V>): Promise<V> {
        const entry = this._getEntry(key, true);
        if (entry) return Promise.resolve(entry.data);

        const pending = this._pending.get(key);
        if (pending) return pending;

        const request = Promise.resolve().then(load).then(value => {
            if (this._pending.get(key) === request) this.set(key, value);
            return value;
        }).finally(() => {
            if (this._pending.get(key) === request) this._pending.delete(key);
        });
        this._pending.set(key, request);
        return request;
    }

    set(key: K, value: V, options?: CacheSetOptions): void {
        const ttl = options?.ttl ?? this._ttl;
        if (!Number.isFinite(ttl) || ttl < 0) throw new AxiniteTypeError("Cache TTL must be a finite non-negative number.");
        this.remove(key);
        const ignoreMax = options?.ignoreMax ?? false;
        const doNotExpire = options?.doNotExpire ?? false;
        if ((!ignoreMax && this._max === 0) || (!doNotExpire && ttl === 0)) return;
        if (!ignoreMax && this._count === this._max) this._removeLRU();

        const entry: Wrapper<V> = { data: value, ignoreMax };
        this._map.set(key, entry);
        if (!ignoreMax) this._count++;
        if (doNotExpire) return;

        const expiresAt = performance.now() + ttl;
        entry.expiresAt = expiresAt;
        const expire = (): void => {
            if (this._map.get(key) !== entry) return;
            const remaining = expiresAt - performance.now();
            if (remaining <= 0) {
                this.remove(key);
                return;
            }
            entry.timeout = setTimeout(expire, Math.ceil(Math.min(remaining, MAX_TIMER_DELAY))).unref();
        };
        expire();
    }

    remove(key: K): boolean {
        this._pending.delete(key);
        const entry = this._map.get(key);
        if (!entry) return false;
        clearTimeout(entry.timeout);
        if (!entry.ignoreMax) this._count--;
        return this._map.delete(key);
    }

    has(key: K): boolean {
        return this._getEntry(key) !== undefined;
    }
}
