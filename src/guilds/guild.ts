import REST, { getRest, parseSearchParams } from "../api/REST.js";
import BitWise from "../lib/bitwise.js";
import { getDispatchCache } from "../lib/dispatchCache.js";
import { IncludesKeys } from "../lib/typeCheck.js";
import Axinite from "../main/index.js";
import { getPermissionNames } from "../users/permissions.js";
import { GLD_AFKTimeout, GLD_DefaultMessageNotificationLevel, GLD_ExplicitContentFilterLevel, GLD_MemberFlags, GLD_SystemChannelFlags, GLD_VerificationLevelMap, type GLD_Guild, type GLD_GuildModifyData, type GLD_Integration, type GLD_Member, type GLD_MemberBan, type GLD_Preview, type GLD_Prune, type GLD_VanityURL, type GLD_Widget, type GLD_WidgetSettings } from "./types.js";

// TODO: GLD_Member 등의 flags를 string[]으로 반환되게
// TODO: member는 Guild.members.modify로 이동, role은 Guild.roles.modify로 이동

const memberFlagNames = Object.keys(GLD_MemberFlags) as (keyof typeof GLD_MemberFlags)[];

class Guild {
    declare static [Symbol.hasInstance]: (value: unknown) => value is Guild;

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

    public static async widget(id: string, app?: Axinite) {
        return await (app ? app["_rest"] : getRest()).get<GLD_Widget>(`/guilds/${id}/widget.json`);
    }

    public static async widgetImage(id: string, style: "shield" | "banner1" | "banner2" | "banner3" | "banner4" = "shield", app?: Axinite) {
        return await (app ? app["_rest"] : getRest()).binary(`/guilds/${id}/widget.png?style=${style}`);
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

    readonly members = {
        list: async (limit: number = 100, after?: string) => {
            return await this._rest.get<GLD_Member[]>(`/guilds/${this._data.id}/members${parseSearchParams({
                limit,
                after
            })}`);
        },

        get: async (userId: string) => {
            const member = await this._rest.get<GLD_Member<false>>(`/guilds/${this._data.id}/members/${userId}`);
            const flags = memberFlagNames.filter(name => (member.flags & GLD_MemberFlags[name]) !== 0);
            return { ...member, flags } as GLD_Member<true>;
        },

        search: async (query: string, limit: number = 100) => {
            return await this._rest.get<GLD_Member[]>(`/guilds/${this._data.id}/members/search${parseSearchParams({
                query,
                limit
            })}`);
        },

        add: async (userId: string, options: { "access_token": string, "nick"?: string, "roleIds"?: string[], "mute"?: boolean, "deaf"?: boolean }) => {
            return await this._rest.patch<GLD_Member>(`/guilds/${this._data.id}/members/${userId}`, {
                "body": {
                    "access_token": options.access_token,
                    "nick": options.nick,
                    "roles": options.roleIds,
                    "mute": options.mute,
                    "deaf": options.deaf,
                }
            });
        },

        permissions: async (userId: string): Promise<string[]> => {
            return getPermissionNames((await this._rest.get<{ "permissions": string }>(`/guilds/${this._data.id}/permissions/member/${userId}`)).permissions);
        },

        modify: async (userId: string, options: Partial<{
            "nick": string,
            "roleIds": string[],
            "mute": boolean,
            "deaf": boolean,
            "channel_id": string,
            /** Date | ISO8601 timestamp | unix in milliseconds */
            "communication_disabled_until": Date | string | number,
            "flags": (keyof typeof GLD_MemberFlags)[] | number
        }>, reason?: string) => {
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
        },

        modifyMe: async (options: Partial<{ "nick": string, "banner": string, "avatar": string, "bio": string }>, reason?: string) => {
            return await this._rest.patch<GLD_Member>(`/guilds/${this._data.id}/members/@me`, {
                "body": options,
                "headers": reason ? { "X-Audit-Log-Reason": reason } : {}
            });
        },

        kick: async (id: string, reason?: string) => {
            return await this._rest.delete(`/guilds/${this._data.id}/members/${id}`, {
                "headers": reason ? { "X-Audit-Log-Reason": reason } : {}
            });
        },

        listBans: async (options?: { limit: number, before: string, after: string }) => {
            return await this._rest.get<GLD_MemberBan[]>(`/guilds/${this._data.id}/bans${parseSearchParams({
                "limit": options?.limit,
                "before": options?.before,
                "after": options?.after
            })}`);
        },

        getBan: async (userId: string) => {
            return await this._rest.get<GLD_MemberBan>(`/guilds/${this._data.id}/bans/${userId}`);
        },

        ban: async (userId: string, options?: { deleteMessagesIn?: number, reason?: string }) => {
            return await this._rest.put(`/guilds/${this._data.id}/bans/${userId}`, {
                "body": {
                    "delete_messages_seconds": options?.deleteMessagesIn
                },
                "headers": options?.reason ? { "X-Audit-Log-Reason": options?.reason } : undefined
            });
        },

        unban: async (userId: string, reason?: string) => {
            return await this._rest.delete(`/guilds/${this._data.id}/bans/${userId}`, {
                "headers": reason ? { "X-Audit-Log-Reason": reason } : undefined
            });
        },

        banMultiple: async (userIds: string[], options?: { deleteMessagesIn?: number, reason?: string }) => {
            return await this._rest.post(`/guilds/${this._data.id}/bulk-ban`, {
                "body": {
                    "delete_messages_seconds": options?.deleteMessagesIn,
                    "user_ids": userIds.join(",")
                },
                "headers": options?.reason ? { "X-Audit-Log-Reason": options?.reason } : undefined
            });
        }
    };

    // TODO: Role 클래스 작업하면 https://docs.discord.com/developers/resources/guild#add-guild-member-role 구현

    async pruneCount(options?: {
        days?: number,
        include_roles?: string[]
    }) {
        return await this._rest.get<GLD_Prune>(`/guilds/${this._data.id}/prune${parseSearchParams(options ?? {})}`);
    }

    async beginPrune<T extends boolean = true>(options?: {
        days?: number,
        include_roles?: string[],
        compute_prune_count?: T
    }, reason?: string) {
        return await this._rest.post<GLD_Prune<T extends true ? number : null>>(`/guilds/${this._data.id}/prune`, {
            "body": options,
            "headers": reason ? { "X-Audit-Log-Reason": reason } : undefined
        });
    }

    // TODO: voice/types.ts 작성하면 https://docs.discord.com/developers/resources/guild#get-guild-voice-regions 구현

    // TODO: invites 새로 작업해서 https://docs.discord.com/developers/resources/guild#get-guild-invites

    async integrations() {
        return await this._rest.get<GLD_Integration[]>(`/guilds/${this._data.id}/integrations`);
    }

    async removeIntegration(id: string, reason?: string) {
        return await this._rest.delete(`/guilds/${this._data.id}/integrations/${id}`, {
            "headers": reason ? { "X-Audit-Log-Reason": reason } : undefined
        });
    }

    async widgetSettings() {
        return await this._rest.get<GLD_WidgetSettings>(`/guilds/${this._data.id}/widget`);
    }

    async modifyWidgetSettings(data: GLD_WidgetSettings, reason?: string) {
        return await this._rest.patch<GLD_WidgetSettings>(`/guilds/${this._data.id}/widget`, {
            "body": data,
            "headers": reason ? { "X-Audit-Log-Reason": reason } : undefined,
        });
    }

    async vanityURL() {
        return await this._rest.get<GLD_VanityURL>(`/guilds/${this._data.id}/vanity-url`);
    }

    async welcomeScreen() {

    }
}

type PublicGuild = Guild;
const PublicGuild: Omit<typeof Guild, Exclude<keyof Function, typeof Symbol.hasInstance>> = Guild;

export { PublicGuild as default };
