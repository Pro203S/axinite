import type {
    CNL_Channel, CNL_ChannelInfoData, CNL_ChannelPinsUpdateData, CNL_GuildChannel, CNL_InviteCreateData, CNL_InviteDeleteData, CNL_ResolvedChannel,
    CNL_StageInstance, CNL_Thread, CNL_ThreadCreateData, CNL_ThreadDeleteData, CNL_ThreadListSyncData, CNL_ThreadMemberUpdateData,
    CNL_ThreadMembersUpdateData, CNL_VoiceChannelEffectSendData, CNL_VoiceChannelStartTimeUpdateData, CNL_VoiceChannelStatusUpdateData,
    CNL_VoiceServerUpdateData, CNL_VoiceState, CNL_WebhooksUpdateData
} from "../channels/types.js";
import type {
    GLD_AuditLogEntryCreateData, GLD_AutoModerationActionExecutionData, GLD_AutoModerationRule, GLD_EmojisUpdateData, GLD_Guild,
    GLD_GuildCreateData, GLD_GuildDeleteData, GLD_IntegrationData, GLD_IntegrationDeleteData, GLD_IntegrationsUpdateData, GLD_Member,
    GLD_MemberAddData, GLD_MemberUpdateData, GLD_MembersChunkData, GLD_Role, GLD_RoleData, GLD_RoleDeleteData, GLD_ScheduledEvent,
    GLD_ScheduledEventUserData, GLD_SoundboardSound, GLD_SoundboardSoundDeleteData, GLD_SoundboardSoundsData, GLD_StickersUpdateData,
    GLD_UnavailableGuild, GLD_UserEventData
} from "../guilds/types.js";
import type {
    MSG_Attachment, MSG_ComponentInteractionData, MSG_Message, MSG_MessageCreateData, MSG_MessageDeleteBulkData, MSG_MessageDeleteData,
    MSG_MessageUpdateData, MSG_ModalSubmitData, MSG_PollVoteData, MSG_ReactionAddData, MSG_ReactionRemoveAllData,
    MSG_ReactionRemoveData, MSG_ReactionRemoveEmojiData, MSG_TypingStartData
} from "../messages/types.js";
import type { USR_Presence, USR_PresenceUpdateData, USR_User } from "../users/types.js";

export interface GET_GatewayBot {
    "url": string,
    "shards": number,
    "session_start_limit": {
        "total": number,
        "remaining": number,
        "reset_after": number,
        "max_concurrency": number
    }
}

export type GAT_GatewayPayload<T extends boolean, D, Kind extends (T extends true ? string : number)> = {
    "d": D;
} & (T extends true ? { "op": 0; "s": number; "t": Kind } : { "op": Kind; "s"?: number });

export type GAT_ReadyData = {
    "v": number;
    "user": USR_User;
    "guilds": GLD_UnavailableGuild[];
    "session_id": string;
    "resume_gateway_url": string;
    "shard"?: [id: number, count: number];
    "application": Pick<GAT_Application, "id" | "flags" | "flags_new">;
};

export type GAT_ResumedData = { "_trace"?: string[] } | null;

export type GAT_Application = {
    "id": string;
    "name": string;
    "icon": string | null;
    "description": string;
    "rpc_origins"?: string[];
    "bot_public": boolean;
    "bot_require_code_grant": boolean;
    "bot"?: Partial<USR_User>;
    "terms_of_service_url"?: string;
    "privacy_policy_url"?: string;
    "owner"?: Partial<USR_User>;
    "verify_key": string;
    "team": GAT_Team | null;
    "guild_id"?: string;
    "guild"?: Partial<GLD_Guild>;
    "primary_sku_id"?: string;
    "slug"?: string;
    "cover_image"?: string;
    "flags"?: number;
    "flags_new"?: string;
    "approximate_guild_count"?: number;
    "approximate_user_install_count"?: number;
    "approximate_user_authorization_count"?: number;
    "redirect_uris"?: string[];
    "interactions_endpoint_url"?: string | null;
    "role_connections_verification_url"?: string | null;
    "event_webhooks_url"?: string | null;
    "event_webhooks_status"?: 1 | 2 | 3;
    "event_webhooks_types"?: string[];
    "tags"?: string[];
    "install_params"?: GAT_InstallParams;
    "integration_types_config"?: Partial<Record<0 | 1, { "oauth2_install_params"?: GAT_InstallParams }>>;
    "custom_install_url"?: string;
};

export type GAT_InstallParams = { "scopes": string[]; "permissions": string };

export type GAT_Team = {
    "id": string;
    "name": string;
    "icon": string | null;
    "owner_user_id": string;
    "members": GAT_TeamMember[];
};

export type GAT_TeamMember = {
    "user": USR_User;
    "team_id": string;
    "membership_state": 1 | 2;
    "role": "admin" | "developer" | "read_only";
    "permissions"?: string[];
};

export type GAT_CommandPermissionsUpdateData = {
    "id": string;
    "application_id": string;
    "guild_id": string;
    "permissions": { "id": string; "type": 1 | 2 | 3; "permission": boolean }[];
};

export type GAT_Entitlement = {
    "id": string;
    "sku_id": string;
    "application_id": string;
    "user_id"?: string;
    "type": number;
    "deleted": boolean;
    "starts_at": string | null;
    "ends_at": string | null;
    "guild_id"?: string;
    "consumed"?: boolean;
};

export type GAT_Subscription = {
    "id": string;
    "user_id": string;
    "sku_ids": string[];
    "entitlement_ids": string[];
    "renewal_sku_ids": string[] | null;
    "current_period_start": string;
    "current_period_end": string;
    "status": 0 | 1 | 2;
    "canceled_at": string | null;
    "country"?: string;
};

export type GAT_AuthorizingIntegrationOwners = Partial<Record<0 | 1, string>>;

export type GAT_ResolvedData = {
    "users"?: Record<string, USR_User>;
    "members"?: Record<string, Omit<GLD_Member, "user" | "deaf" | "mute">>;
    "roles"?: Record<string, GLD_Role>;
    "channels"?: Record<string, CNL_ResolvedChannel>;
    "messages"?: Record<string, Partial<MSG_Message>>;
    "attachments"?: Record<string, MSG_Attachment>;
};

export type GAT_CommandOption = { "name": string; "focused"?: boolean } & (
    { "type": 1 | 2; "options"?: GAT_CommandOption[]; "value"?: never } |
    { "type": 3 | 6 | 7 | 8 | 9 | 11; "value": string; "options"?: never } |
    { "type": 4 | 10; "value": number; "options"?: never } |
    { "type": 5; "value": boolean; "options"?: never }
);

export type GAT_CommandInteractionData = {
    "id": string;
    "name": string;
    "type": 1 | 2 | 3 | 4;
    "resolved"?: GAT_ResolvedData;
    "options"?: GAT_CommandOption[];
    "guild_id"?: string;
    "target_id"?: string;
};

type GAT_InteractionBase = {
    "id": string;
    "application_id": string;
    "guild"?: Partial<GLD_Guild>;
    "guild_id"?: string;
    "channel"?: Partial<CNL_Channel>;
    "channel_id"?: string;
    "member"?: GLD_Member;
    "user"?: USR_User;
    "token": string;
    "version": number;
    "message"?: MSG_Message;
    "app_permissions": string;
    "locale"?: string;
    "guild_locale"?: string;
    "entitlements": GAT_Entitlement[];
    "authorizing_integration_owners": GAT_AuthorizingIntegrationOwners;
    "context"?: 0 | 1 | 2;
    "attachment_size_limit": number;
};

export type GAT_Interaction = GAT_InteractionBase & (
    { "type": 1; "data"?: never } |
    { "type": 2 | 4; "data": GAT_CommandInteractionData } |
    { "type": 3; "data": MSG_ComponentInteractionData } |
    { "type": 5; "data": MSG_ModalSubmitData }
);

export type GAT_CommandInteraction = GAT_InteractionBase & GAT_CommandInteractionData;
export type GAT_ComponentInteractionInteraction = GAT_InteractionBase & MSG_ComponentInteractionData;
export type GAT_ModalSubmitInteraction = GAT_InteractionBase & MSG_ModalSubmitData;

export type GAT_RateLimitedData = {
    "opcode": 8;
    "retry_after": number;
    "meta": { "guild_id": string; "nonce"?: string };
};

export type GAT_DispatchEvents =
    GAT_GatewayPayload<true, GAT_ReadyData, "READY"> |
    GAT_GatewayPayload<true, GAT_ResumedData, "RESUMED"> |
    GAT_GatewayPayload<true, GAT_RateLimitedData, "RATE_LIMITED"> |
    GAT_GatewayPayload<true, GAT_CommandPermissionsUpdateData, "APPLICATION_COMMAND_PERMISSIONS_UPDATE"> |
    GAT_GatewayPayload<true, GLD_AutoModerationRule, "AUTO_MODERATION_RULE_CREATE"> |
    GAT_GatewayPayload<true, GLD_AutoModerationRule, "AUTO_MODERATION_RULE_UPDATE"> |
    GAT_GatewayPayload<true, GLD_AutoModerationRule, "AUTO_MODERATION_RULE_DELETE"> |
    GAT_GatewayPayload<true, GLD_AutoModerationActionExecutionData, "AUTO_MODERATION_ACTION_EXECUTION"> |
    GAT_GatewayPayload<true, CNL_GuildChannel, "CHANNEL_CREATE"> |
    GAT_GatewayPayload<true, CNL_Channel, "CHANNEL_UPDATE"> |
    GAT_GatewayPayload<true, CNL_Channel, "CHANNEL_DELETE"> |
    GAT_GatewayPayload<true, CNL_ChannelInfoData, "CHANNEL_INFO"> |
    GAT_GatewayPayload<true, CNL_ChannelPinsUpdateData, "CHANNEL_PINS_UPDATE"> |
    GAT_GatewayPayload<true, CNL_ThreadCreateData, "THREAD_CREATE"> |
    GAT_GatewayPayload<true, CNL_Thread, "THREAD_UPDATE"> |
    GAT_GatewayPayload<true, CNL_ThreadDeleteData, "THREAD_DELETE"> |
    GAT_GatewayPayload<true, CNL_ThreadListSyncData, "THREAD_LIST_SYNC"> |
    GAT_GatewayPayload<true, CNL_ThreadMemberUpdateData, "THREAD_MEMBER_UPDATE"> |
    GAT_GatewayPayload<true, CNL_ThreadMembersUpdateData, "THREAD_MEMBERS_UPDATE"> |
    GAT_GatewayPayload<true, GAT_Entitlement, "ENTITLEMENT_CREATE"> |
    GAT_GatewayPayload<true, GAT_Entitlement, "ENTITLEMENT_UPDATE"> |
    GAT_GatewayPayload<true, GAT_Entitlement, "ENTITLEMENT_DELETE"> |
    GAT_GatewayPayload<true, GLD_GuildCreateData, "GUILD_CREATE"> |
    GAT_GatewayPayload<true, GLD_Guild, "GUILD_UPDATE"> |
    GAT_GatewayPayload<true, GLD_GuildDeleteData, "GUILD_DELETE"> |
    GAT_GatewayPayload<true, GLD_AuditLogEntryCreateData, "GUILD_AUDIT_LOG_ENTRY_CREATE"> |
    GAT_GatewayPayload<true, GLD_UserEventData, "GUILD_BAN_ADD"> |
    GAT_GatewayPayload<true, GLD_UserEventData, "GUILD_BAN_REMOVE"> |
    GAT_GatewayPayload<true, GLD_EmojisUpdateData, "GUILD_EMOJIS_UPDATE"> |
    GAT_GatewayPayload<true, GLD_StickersUpdateData, "GUILD_STICKERS_UPDATE"> |
    GAT_GatewayPayload<true, GLD_IntegrationsUpdateData, "GUILD_INTEGRATIONS_UPDATE"> |
    GAT_GatewayPayload<true, GLD_MemberAddData, "GUILD_MEMBER_ADD"> |
    GAT_GatewayPayload<true, GLD_UserEventData, "GUILD_MEMBER_REMOVE"> |
    GAT_GatewayPayload<true, GLD_MemberUpdateData, "GUILD_MEMBER_UPDATE"> |
    GAT_GatewayPayload<true, GLD_MembersChunkData, "GUILD_MEMBERS_CHUNK"> |
    GAT_GatewayPayload<true, GLD_RoleData, "GUILD_ROLE_CREATE"> |
    GAT_GatewayPayload<true, GLD_RoleData, "GUILD_ROLE_UPDATE"> |
    GAT_GatewayPayload<true, GLD_RoleDeleteData, "GUILD_ROLE_DELETE"> |
    GAT_GatewayPayload<true, GLD_ScheduledEvent, "GUILD_SCHEDULED_EVENT_CREATE"> |
    GAT_GatewayPayload<true, GLD_ScheduledEvent, "GUILD_SCHEDULED_EVENT_UPDATE"> |
    GAT_GatewayPayload<true, GLD_ScheduledEvent, "GUILD_SCHEDULED_EVENT_DELETE"> |
    GAT_GatewayPayload<true, GLD_ScheduledEventUserData, "GUILD_SCHEDULED_EVENT_USER_ADD"> |
    GAT_GatewayPayload<true, GLD_ScheduledEventUserData, "GUILD_SCHEDULED_EVENT_USER_REMOVE"> |
    GAT_GatewayPayload<true, GLD_SoundboardSound, "GUILD_SOUNDBOARD_SOUND_CREATE"> |
    GAT_GatewayPayload<true, GLD_SoundboardSound, "GUILD_SOUNDBOARD_SOUND_UPDATE"> |
    GAT_GatewayPayload<true, GLD_SoundboardSoundDeleteData, "GUILD_SOUNDBOARD_SOUND_DELETE"> |
    GAT_GatewayPayload<true, GLD_SoundboardSoundsData, "GUILD_SOUNDBOARD_SOUNDS_UPDATE"> |
    GAT_GatewayPayload<true, GLD_SoundboardSoundsData, "SOUNDBOARD_SOUNDS"> |
    GAT_GatewayPayload<true, GLD_IntegrationData, "INTEGRATION_CREATE"> |
    GAT_GatewayPayload<true, GLD_IntegrationData, "INTEGRATION_UPDATE"> |
    GAT_GatewayPayload<true, GLD_IntegrationDeleteData, "INTEGRATION_DELETE"> |
    GAT_GatewayPayload<true, GAT_Interaction, "INTERACTION_CREATE"> |
    GAT_GatewayPayload<true, CNL_InviteCreateData, "INVITE_CREATE"> |
    GAT_GatewayPayload<true, CNL_InviteDeleteData, "INVITE_DELETE"> |
    GAT_GatewayPayload<true, MSG_MessageCreateData, "MESSAGE_CREATE"> |
    GAT_GatewayPayload<true, MSG_MessageUpdateData, "MESSAGE_UPDATE"> |
    GAT_GatewayPayload<true, MSG_MessageDeleteData, "MESSAGE_DELETE"> |
    GAT_GatewayPayload<true, MSG_MessageDeleteBulkData, "MESSAGE_DELETE_BULK"> |
    GAT_GatewayPayload<true, MSG_ReactionAddData, "MESSAGE_REACTION_ADD"> |
    GAT_GatewayPayload<true, MSG_ReactionRemoveData, "MESSAGE_REACTION_REMOVE"> |
    GAT_GatewayPayload<true, MSG_ReactionRemoveAllData, "MESSAGE_REACTION_REMOVE_ALL"> |
    GAT_GatewayPayload<true, MSG_ReactionRemoveEmojiData, "MESSAGE_REACTION_REMOVE_EMOJI"> |
    GAT_GatewayPayload<true, USR_Presence, "PRESENCE_UPDATE"> |
    GAT_GatewayPayload<true, CNL_StageInstance, "STAGE_INSTANCE_CREATE"> |
    GAT_GatewayPayload<true, CNL_StageInstance, "STAGE_INSTANCE_UPDATE"> |
    GAT_GatewayPayload<true, CNL_StageInstance, "STAGE_INSTANCE_DELETE"> |
    GAT_GatewayPayload<true, GAT_Subscription, "SUBSCRIPTION_CREATE"> |
    GAT_GatewayPayload<true, GAT_Subscription, "SUBSCRIPTION_UPDATE"> |
    GAT_GatewayPayload<true, GAT_Subscription, "SUBSCRIPTION_DELETE"> |
    GAT_GatewayPayload<true, MSG_TypingStartData, "TYPING_START"> |
    GAT_GatewayPayload<true, USR_User, "USER_UPDATE"> |
    GAT_GatewayPayload<true, CNL_VoiceChannelEffectSendData, "VOICE_CHANNEL_EFFECT_SEND"> |
    GAT_GatewayPayload<true, CNL_VoiceChannelStartTimeUpdateData, "VOICE_CHANNEL_START_TIME_UPDATE"> |
    GAT_GatewayPayload<true, CNL_VoiceChannelStatusUpdateData, "VOICE_CHANNEL_STATUS_UPDATE"> |
    GAT_GatewayPayload<true, CNL_VoiceState, "VOICE_STATE_UPDATE"> |
    GAT_GatewayPayload<true, CNL_VoiceServerUpdateData, "VOICE_SERVER_UPDATE"> |
    GAT_GatewayPayload<true, CNL_WebhooksUpdateData, "WEBHOOKS_UPDATE"> |
    GAT_GatewayPayload<true, MSG_PollVoteData, "MESSAGE_POLL_VOTE_ADD"> |
    GAT_GatewayPayload<true, MSG_PollVoteData, "MESSAGE_POLL_VOTE_REMOVE">;

export type GAT_ReceiveEvents =
    GAT_DispatchEvents |
    GAT_GatewayPayload<false, null, 1> |
    GAT_GatewayPayload<false, null, 7> |
    GAT_GatewayPayload<false, boolean, 9> |
    GAT_GatewayPayload<false, { "heartbeat_interval": number; }, 10> |
    GAT_GatewayPayload<false, null, 11>;

type WithoutSequence<Payload> = Payload extends unknown ? Omit<Payload, "s"> : never;

export type GAT_SendEvents =
    WithoutSequence<GAT_GatewayPayload<false, {
        "token": string,
        "properties": {
            "os": string,
            "browser": "axinite",
            "device": "axinite"
        },
        "compress": boolean,
        "large_threshold": number,
        "shard": [number, number],
        "intents": number
    }, 2> |
    // resume
    GAT_GatewayPayload<false, {
        "token": string,
        "session_id": string,
        "seq": number
    }, 6> |
    // request guild
    GAT_GatewayPayload<false, {
        "guild_id": string,
        "query"?: string,
        "limit": number,
        "presences"?: boolean,
        "user_ids"?: string[],
        "nonce"?: string
    }, 8> |
    // request soundboard
    GAT_GatewayPayload<false, {
        "guild_ids": string[]
    }, 31> |
    // channel please
    GAT_GatewayPayload<false, {
        "guild_ids": string[],
        "fields": ("status" | "voice_start_time")[]
    }, 43> |
    // update voice state
    GAT_GatewayPayload<false, {
        "guild_id": string,
        "channel_id"?: string,
        "self_mute": boolean,
        "self_deaf": boolean
    }, 4> |
    // update presence
    GAT_GatewayPayload<false, USR_PresenceUpdateData, 3>>;

export type GAT_AuthenticatePayload =
    GAT_GatewayPayload<false, { "token": string; "intents": number; "properties": { "os": string; "browser": string; "device": string }; "shard": [number, number] }, 2> |
    GAT_GatewayPayload<false, { "token": string; "session_id": string; "seq": number }, 6>;
