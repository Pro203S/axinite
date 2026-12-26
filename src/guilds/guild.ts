import { getRest } from "../api/REST.js";
import { CacheStorage } from "../lib/cache.js";
import type { GLD_Preview, GLD_Guild, GLD_GuildModifyData } from "./types.js";

export default class Guild {
    private _data!: GLD_Guild;

    private constructor() { }

    data() {
        return this._data;
    }

    async preview(): Promise<GLD_Preview> {
        const key = `guilds_${this._data.id}_preview`;
        if (CacheStorage.has(key)) return CacheStorage.get(key);

        const r = await getRest().get(`/guilds/${this._data.id}/preview`);
        
        CacheStorage.set(key, r);
        return r;
    }

    async modify(data: GLD_GuildModifyData, reason?: string): Promise<this> {
        const key = `guilds_${this._data.id}`;

        const r = await getRest().patch<GLD_Guild>(`/guilds/${this._data.id}`, {
            "body": data,
            "headers": reason ? {
                "X-Audit-Log-Reason": reason
            } : {}
        });
        CacheStorage.set(key, r);
        
        this._data = r;
        return this;
    }

    // TODO: 길드 채널 get, create, modify (https://docs.discord.com/developers/resources/guild#get-guild-channels)


}
