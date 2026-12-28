import { getRest, type default as REST } from "../api/REST.js";
import CacheStorage from "../lib/cache.js";
import type { GLD_Preview, GLD_Guild, GLD_GuildModifyData } from "./types.js";

type GuildCache = { data: CacheStorage<string, GLD_Guild>; previews: CacheStorage<string, GLD_Preview> };

let guildCaches = new WeakMap<REST, GuildCache>();

export function getGuildCache(rest: REST): GuildCache {
    let cache = guildCaches.get(rest);
    if (!cache) {
        cache = { data: new CacheStorage(), previews: new CacheStorage() };
        guildCaches.set(rest, cache);
    }
    return cache;
}

export function clearGuildCache(): void {
    guildCaches = new WeakMap();
}

export default class Guild {
    private _data!: GLD_Guild;

    private constructor() { }

    data() {
        return this._data;
    }

    async preview(): Promise<GLD_Preview> {
        const rest = getRest();
        const id = this._data.id;
        return getGuildCache(rest).previews.getOrLoad(id, () => rest.get<GLD_Preview>(`/guilds/${id}/preview`, { doNotCache: true }));
    }

    async modify(data: GLD_GuildModifyData, reason?: string): Promise<this> {
        const rest = getRest();
        const cache = getGuildCache(rest);
        const id = this._data.id;
        const r = await rest.patch<GLD_Guild>(`/guilds/${id}`, {
            "body": data,
            "headers": reason ? {
                "X-Audit-Log-Reason": reason
            } : {}
        });
        cache.data.set(id, r);
        cache.previews.remove(id);

        this._data = r;
        return this;
    }

    // TODO: 길드 채널 get, create, modify (https://docs.discord.com/developers/resources/guild#get-guild-channels)


}
