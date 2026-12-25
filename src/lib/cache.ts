const defaultCacheTime = 2 * 60 * 60;
const maxTimerDelay = 2_147_483_647;

type CacheEntry = {
    value: unknown;
    expiresAt: number;
    timer?: ReturnType<typeof setTimeout>;
};

const cacheMap = new Map<string, CacheEntry>();
let cacheTime = defaultCacheTime;

export function setCacheTime(seconds = defaultCacheTime): void {
    cacheTime = Number.isFinite(seconds) ? Math.max(0, seconds) : defaultCacheTime;
}

function deleteEntry(key: string): boolean {
    clearTimeout(cacheMap.get(key)?.timer);
    return cacheMap.delete(key);
}

function getEntry(key: string): CacheEntry | undefined {
    const entry = cacheMap.get(key);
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

        cacheMap.set(key, entry);
        expire();
    },
    delete: deleteEntry,
    deleteStartsWith(key: string) {
        for (const mKey of cacheMap.keys()) {
            if (!mKey.startsWith(key)) continue;
            deleteEntry(mKey);
        }
    }
};
