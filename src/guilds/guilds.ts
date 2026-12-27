import { getRest, getScopedRest } from "../api/REST.js";
import { globals } from "../lib/global.js";
import Guild, { clearGuildCache, getGuildCache } from "./guild.js";
import { type GLD_Guild } from "./types.js";

const Guilds = {
    async get(id: string): Promise<Guild> {
        const rest = getRest();
        const data = await getGuildCache(rest).data.getOrLoad(id, () => rest.get<GLD_Guild>(`/guilds/${id}?with_count=1`, { doNotCache: true }));
        return Object.assign(Object.create(Guild.prototype), { _data: data }) as Guild;
    },

    removeCacheFor(id: string) {
        const rest = getScopedRest() ?? globals.currentRest;
        if (!rest) return;
        const cache = getGuildCache(rest);
        cache.data.delete(id);
        cache.previews.delete(id);
    },

    removeCacheAll() {
        clearGuildCache();
    }
};

export default Guilds;
