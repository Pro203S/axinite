import { getRest } from "../api/REST.js";
import { CacheStorage } from "../lib/cache.js";
import type { GLD_Preview, GLD_Guild } from "./types.js";

export default class Guild {
    private _data!: GLD_Guild;

    private constructor() { }

    async preview(): Promise<GLD_Preview> {
        const key = `guilds_${this._data.id}_preview`;
        if (CacheStorage.has(key)) return CacheStorage.get(key);

        const r = await getRest().get(`/guilds/${this._data.id}/preview`);
        
        CacheStorage.set(key, r);
        return r;
    }
}
