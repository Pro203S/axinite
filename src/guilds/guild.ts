import REST, { getRest } from "../api/REST.js";
import { getDispatchCache } from "../lib/dispatchCache.js";
import Axinite from "../main/index.js";
import type { GLD_Guild } from "./types.js";

export default class Guild {
    private constructor(private _data: GLD_Guild, private _rest: REST) { };

    public static async get(id: string, app?: Axinite) {
        const rest = app ? app["_rest"] : getRest();
        const cache = getDispatchCache(rest).guilds;
        
        const cached = cache.get(id);
        if (cached) {
            return new Guild(cached, rest);
        }

        const guild = await rest.get<GLD_Guild>(`/guilds/${id}`);
        cache.set(id, guild);

        return new Guild(guild, rest);
    }

    async guild() {
        
    }
}
