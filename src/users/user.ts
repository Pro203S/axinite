import REST, { getRest, parseSearchParams } from "../api/REST.js";
import type { GLD_Guild, GLD_Member } from "../guilds/types.js";
import Axinite from "../main/index.js";
import type { USR_User } from "./types.js";

export default class User {
    private constructor(private _data: USR_User, private _rest: REST) { };

    public static async get(id: string, app?: Axinite) {
        return await (app ? app["_rest"] : getRest()).get<USR_User>(`/users/${id}`);
    }

    public static async current(app?: Axinite) {
        const rest = app ? app["_rest"] : getRest();
        const data = await rest.get<USR_User>(`/users/@me`);
        return new this(data, rest);
    }

    async info() {
        return this._data;
    }

    async modify({ username, avatar, banner }: Partial<{ username: string, avatar: string, banner: string }>) {
        this._rest.patch(`/users/@me`, {
            "body": {
                username,
                avatar,
                banner
            }
        });
    }

    async guilds(options?: Partial<{ before: string, after: string, limit: number, shard: number }>): Promise<GLD_Guild[]> {
        const { before, after, limit, shard } = options ?? {};
        const guilds = this._rest.get(`/users/@me/guilds?${parseSearchParams({
            "before": before,
            "after": after,
            "limit": limit ? String(limit) : undefined,
            "shard": shard !== undefined ? String(shard) : undefined,
            "with_counts": "1"
        })}`);

        return guilds;
    }

    async leaveGuild(guildId: string): Promise<void> {
        await this._rest.delete(`/users/@me/guilds/${guildId}`);
    }

    // TODO: Channel 클래스 만들면 https://docs.discord.com/developers/resources/user#create-dm 구현
}
