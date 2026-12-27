export default class CacheMap<K, V> extends Map<K, Promise<V>> {
    getOrLoad(key: K, load: () => Promise<V>): Promise<V> {
        const cached = this.get(key);
        if (cached) return cached;

        const request = load().catch((error: unknown) => {
            if (this.get(key) === request) this.delete(key);
            throw error;
        });
        this.set(key, request);
        return request;
    }
}
