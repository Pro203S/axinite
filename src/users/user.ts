import REST, { getRest } from "../api/REST.js";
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

    async guilds({ }: Partial<{ before: string, after: string, limit: number, shard: number, }>) {
        
    }
}
