import { getRest } from "../api/REST.js";
import { CacheStorage } from "../lib/cache.js";
import Guild from "./guild.js";
import { type GLD_Guild } from "./types.js";

const Guilds = {
    async get(id: string): Promise<Guild> {
        const cacheKey = `guilds_${id}`;
        if (CacheStorage.has(cacheKey)) {
            const guild = Object.create(Guild.prototype);
            (guild as any)._data = CacheStorage.get(cacheKey);
            return guild;
        }
        
        const rest = getRest();
        const r = await rest.get<GLD_Guild>(`/guilds/${id}?with_count=1`);

        const guild = Object.create(Guild.prototype);
        (guild as any)._data = r;
        return guild;
    },

    removeCacheFor(id: string) {
        CacheStorage.delete(`guilds_${id}`);
    },

    removeCacheAll() {
        CacheStorage.deleteStartsWith(`guilds`);
    }
};

export default Guilds;
