import { globals, type CacheEntry } from "./global.js";

const defaultCacheTime = 2 * 60 * 60;
const maxTimerDelay = 2_147_483_647;

function deleteEntry(key: string): boolean {
    clearTimeout(globals.cacheEntries.get(key)?.timer);
    return globals.cacheEntries.delete(key);
}

function getEntry(key: string): CacheEntry | undefined {
    const entry = globals.cacheEntries.get(key);
    if (entry && entry.expiresAt <= performance.now()) {
        deleteEntry(key);
        return undefined;
    }
    return entry;
}

export const CacheStorage = {
    get(key: string): any {
        return getEntry(key)?.value;
    },
    has(key: string): boolean {
        return getEntry(key) !== undefined;
    },
    set(key: string, value: unknown): void {
        deleteEntry(key);
        const seconds = globals.config.cacheTime ?? defaultCacheTime;
        const cacheTime = Number.isFinite(seconds) ? Math.max(0, seconds) : defaultCacheTime;
        if (cacheTime === 0) return;

        const entry: CacheEntry = { value, expiresAt: performance.now() + cacheTime * 1000 };
        const expire = (): void => {
            const remaining = entry.expiresAt - performance.now();
            if (remaining <= 0) {
                deleteEntry(key);
                return;
            }
            entry.timer = setTimeout(expire, Math.ceil(Math.min(remaining, maxTimerDelay))).unref();
        };

        globals.cacheEntries.set(key, entry);
        expire();
    },
    delete: deleteEntry,
    deleteStartsWith(key: string) {
        for (const mKey of globals.cacheEntries.keys()) {
            if (!mKey.startsWith(key)) continue;
            deleteEntry(mKey);
        }
    }
};
