import REST, { getRest, parseSearchParams } from "../api/REST.js";
import AxiniteTypeError from "../errors/AxiniteTypeError.js";
import BitWise from "../lib/bitwise.js";
import { getDispatchCache } from "../lib/dispatchCache.js";
import { IncludesKeys } from "../lib/typeCheck.js";
import Axinite from "../main/index.js";
import { getPermissionNames } from "../users/permissions.js";
import { GLD_AFKTimeout, GLD_DefaultMessageNotificationLevel, GLD_ExplicitContentFilterLevel, GLD_MemberFlags, GLD_SystemChannelFlags, GLD_VerificationLevelMap, type GLD_Guild, type GLD_GuildModifyData, type GLD_Member, type GLD_Preview } from "./types.js";

// TODO: GLD_Member 등의 flags를 string[]으로 반환되게
// TODO: member는 Guild.members.modify로 이동, role은 Guild.roles.modify로 이동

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

    public static async preview(id: string, app?: Axinite) {
        return await (app ? app["_rest"] : getRest()).get<GLD_Preview>(`/guilds/${id}/preview`);
    }

    async info(): Promise<GLD_Guild<true>> {
        const cache = getDispatchCache(this._rest).guilds;

        const cached = cache.get(this._data.id);
        if (cached && IncludesKeys(cached, ["approximate_member_count", "approximate_presence_count"])) return cached as GLD_Guild<true>;

        const guild = await this._rest.get<GLD_Guild<true>>(`/guilds/${this._data.id}?with_counts=1`);
        cache.set(this._data.id, guild);

        return guild;
    }

    async modify(data: GLD_GuildModifyData<true>, reason?: string) {
        const guild = await this._rest.patch<GLD_Guild>(`/guilds/${this._data.id}`, {
            "body": {
                ...data,
                "verification_level": data.verification_level ? GLD_VerificationLevelMap[data.verification_level] : undefined,
                "default_message_notifications": data.default_message_notifications ? GLD_DefaultMessageNotificationLevel[data.default_message_notifications] : undefined,
                "explicit_content_filter": data.explicit_content_filter ? GLD_ExplicitContentFilterLevel[data.explicit_content_filter] : undefined,
                "afk_timeout": data.afk_timeout ? GLD_AFKTimeout[data.afk_timeout] : undefined,
                "system_channel_flags": data.system_channel_flags ? GLD_SystemChannelFlags[data.system_channel_flags] : undefined
            } satisfies GLD_GuildModifyData<false>,
            "headers": reason ? {
                "X-Audit-Log-Reason": reason
            } : {}
        });
        const cache = getDispatchCache(this._rest).guilds;
        cache.set(this._data.id, guild);
        this._data = guild;

        return guild;
    }

    // TODO: Channel 클래스 만들면 https://docs.discord.com/developers/resources/guild#get-guild-channels

    async members(limit: number = 100, after?: string) {
        return await this._rest.get<GLD_Member[]>(`/guilds/${this._data.id}/members?${parseSearchParams({
            limit,
            after
        })}`);
    }

    async member(userId: string) {
        return await this._rest.get<GLD_Member[]>(`/guilds/${this._data.id}/members/${userId}`);
    }

    async searchMembers(query: string, limit: number = 100) {
        return await this._rest.get<GLD_Member[]>(`/guilds/${this._data.id}/members/search?${parseSearchParams({
            query,
            limit
        })}`);
    }

    async memberPermissions(userId: string): Promise<string[]> {
        return getPermissionNames((await this._rest.get<{ "permissions": string }>(`/guilds/${this._data.id}/permissions/member/${userId}`)).permissions);
    }

    async addMember(userId: string, options: {
        "access_token": string,
        "nick"?: string,
        "roleIds"?: string[],
        "mute"?: boolean,
        "deaf"?: boolean
    }) {
        return await this._rest.patch<GLD_Member>(`/guilds/${this._data.id}/members/${userId}`, {
            "body": {
                "access_token": options.access_token,
                "nick": options.nick,
                "roles": options.roleIds,
                "mute": options.mute,
                "deaf": options.deaf,
            }
        });
    }

    async modifyMember(userId: string, options: Partial<{
        "nick": string,
        "roleIds": string[],
        "mute": boolean,
        "deaf": boolean,
        "channel_id": string,
        /** Date | ISO8601 timestamp | unix in milliseconds */
        "communication_disabled_until": Date | string | number,
        "flags": (keyof typeof GLD_MemberFlags)[] | number
    }>, reason?: string) {
        return await this._rest.patch<GLD_Member>(`/guilds/${this._data.id}/members/${userId}`, {
            "body": {
                "nick": options.nick,
                "roles": options.roleIds,
                "mute": options.mute,
                "deaf": options.deaf,
                "channel_id": options.channel_id,
                "communication_disabled_until": typeof options.communication_disabled_until === "string" ? options.communication_disabled_until :
                    typeof options.communication_disabled_until === "number" ? new Date(options.communication_disabled_until).toISOString() :
                        options.communication_disabled_until ? options.communication_disabled_until.toISOString() : undefined,
                "flags": options.flags ? typeof options.flags === "number" ? options.flags : BitWise.combine(options.flags.map(v => GLD_MemberFlags[v])) : undefined
            },
            "headers": reason ? { "X-Audit-Log-Reason": reason } : {}
        });
    }

    async modifyCurrentUser(options: Partial<{
        "nick": string,
        "banner": string,
        "avatar": string,
        "bio": string
    }>, reason?: string) {
        return await this._rest.patch<GLD_Member>(`/guilds/${this._data.id}/members/@me`, {
            "body": options,
            "headers": reason ? { "X-Audit-Log-Reason": reason } : {}
        });
    }

    // TODO: Role 클래스 작업하면 https://docs.discord.com/developers/resources/guild#add-guild-member-role 구현

    async kickMember(id: string, reason?: string) {
        return await this._rest.delete(`/guilds/${this._data.id}/members/${id}`, {
            "headers": reason ? { "X-Audit-Log-Reason": reason } : {}
        });
    }

    // https://docs.discord.com/developers/resources/guild#get-guild-bans 부터 작업
}
