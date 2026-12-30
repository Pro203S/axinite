import type {
    CNL_Channel, CNL_ChannelInfoData, CNL_ChannelInfoField, CNL_ChannelPinsUpdateData, CNL_GuildChannel, CNL_InviteCreateData, CNL_InviteDeleteData,
    CNL_StageInstance, CNL_Thread, CNL_ThreadCreateData, CNL_ThreadDeleteData, CNL_ThreadListSyncData, CNL_ThreadMemberUpdateData,
    CNL_ThreadMembersUpdateData, CNL_VoiceChannelEffectSendData, CNL_VoiceChannelStartTimeUpdateData, CNL_VoiceChannelStatusUpdateData,
    CNL_VoiceServerUpdateData, CNL_VoiceState, CNL_WebhooksUpdateData
} from "../channels/types.js";
import type { CMD_ApplicationCommandOptionChoice, CMD_ApplicationCommandOptionMap, CMD_ApplicationCommandOptionName, CMD_ApplicationCommandType } from "../commands/types.js";
import type {
    GLD_AuditLogEntryCreateData, GLD_AutoModerationActionExecutionData, GLD_AutoModerationRule, GLD_EmojisUpdateData, GLD_Guild,
    GLD_GuildCreateData, GLD_GuildDeleteData, GLD_IntegrationData, GLD_IntegrationDeleteData, GLD_IntegrationsUpdateData,
    GLD_Member,
    GLD_MemberAddData, GLD_MemberUpdateData, GLD_MembersChunkData, GLD_Role, GLD_RoleData, GLD_RoleDeleteData, GLD_ScheduledEvent,
    GLD_ScheduledEventUserData, GLD_SoundboardSound, GLD_SoundboardSoundDeleteData, GLD_SoundboardSoundsData, GLD_StickersUpdateData,
    GLD_UnavailableGuild, GLD_UserEventData
} from "../guilds/types.js";
import type {
    MSG_Attachment,
    MSG_Component,
    MSG_CreateMessageBody,
    MSG_Message,
    MSG_MessageCreateData, MSG_MessageDeleteBulkData, MSG_MessageDeleteData,
    MSG_MessageUpdateData, MSG_ModalComponent, MSG_ModalSubmitData, MSG_PollVoteData, MSG_ReactionAddData, MSG_ReactionRemoveAllData,
    MSG_ReactionRemoveData, MSG_ReactionRemoveEmojiData, MSG_TypingStartData
} from "../messages/types.js";
import type { RequiredBy } from "../types.js";
import type { USR_Presence, USR_PresenceUpdatePayload, USR_User } from "../users/types.js";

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

export type GAT_InteractionBase = {
    "id": string,
    "application_id": string;
    "type": 1 | 2 | 3 | 4 | 5;
    "token": string;
    "version": number;
    "guild"?: GLD_Guild,
    "guild_id"?: string;
    "channel"?: CNL_Channel,
    "channel_id"?: string;
    "member"?: GLD_Member,
    "user"?: USR_User,
    "message"?: MSG_Message,
    "app_permissions"?: string,
    "locale": string;
    "guild_locale"?: string;
    "entitlements": GAT_Entitlement[],
    "authorizing_integration_owners": Partial<Record<"0" | "1", string>>,
    "context"?: 0 | 1 | 2; // GUILD, BOT_DM, PRIVATE_CHANNEL
    "attachment_size_limit": number;
};

export type GAT_PingInteraction = RequiredBy<Omit<GAT_InteractionBase,
    "guild" | "guild_id" | "channel" | "channel_id" |
    "member" | "message" | "locale" | "guild_locale" | "context"
>, "user"> & {
    "type": 1,
}

export type GAT_ResolvedData = Partial<{
    "users": Record<string, USR_User>;
    "members": Record<string, Omit<GLD_Member, "user" | "deaf" | "mute">>;
    "roles": Record<string, GLD_Role>;
    "channels": Record<string, CNL_Channel>;
    "messages": Record<string, MSG_Message>;
    "attachments": Record<string, MSG_Attachment>;
}>;

type GAT_ApplicationCommandOptionValues = {
    string: string;
    integer: number;
    boolean: boolean;
    user: string;
    channel: string;
    role: string;
    mentionable: string;
    number: number;
    attachment: string;
};

type GAT_ApplicationCommandOptionValue<Option extends keyof GAT_ApplicationCommandOptionValues, Autocomplete extends boolean> =
    Autocomplete extends true ? (
        Option extends "integer" | "number"
        ? { "value": string; "focused": true } | { "value": number; "focused"?: false }
        : { "value": GAT_ApplicationCommandOptionValues[Option] }
    ) : { "value": GAT_ApplicationCommandOptionValues[Option] };

export type GAT_ApplicationCommandInteractionDataOption<Name extends CMD_ApplicationCommandOptionName = CMD_ApplicationCommandOptionName, Autocomplete extends boolean = false> = {
    [Option in Name]: {
        "name": string;
        "type": (typeof CMD_ApplicationCommandOptionMap)[Option];
        "focused"?: boolean;
    } & (
        Option extends "sub_command_group" ? { "options": GAT_ApplicationCommandInteractionDataOption<"sub_command", Autocomplete>[]; "value"?: never } :
        Option extends "sub_command" ? { "options"?: GAT_ApplicationCommandInteractionDataOption<keyof GAT_ApplicationCommandOptionValues, Autocomplete>[]; "value"?: never } :
        Option extends keyof GAT_ApplicationCommandOptionValues ? { "options"?: never } & GAT_ApplicationCommandOptionValue<Option, Autocomplete> : never
    );
}[Name];

export type GAT_ApplicationCommandInteractionData<Type extends CMD_ApplicationCommandType = CMD_ApplicationCommandType> = {
    "id": string;
    "name": string;
    "type": Type;
    "resolved"?: GAT_ResolvedData;
    "options"?: GAT_ApplicationCommandInteractionDataOption[];
    "guild_id"?: string;
    "target_id"?: string;
};

export type GAT_ApplicationCommandInteraction<Type extends CMD_ApplicationCommandType = CMD_ApplicationCommandType> = GAT_InteractionBase & {
    "type": 2;
    "data": GAT_ApplicationCommandInteractionData<Type>;
};

export type GAT_AutocompleteInteractionDataOption<T = unknown, R extends CMD_ApplicationCommandOptionName = CMD_ApplicationCommandOptionName> = GAT_ApplicationCommandInteractionDataOption<R, true> & { "value"?: T };

export type GAT_AutocompleteInteractionData<R extends CMD_ApplicationCommandOptionName = CMD_ApplicationCommandOptionName> = Omit<GAT_ApplicationCommandInteractionData<1>, "options"> & {
    "options": GAT_AutocompleteInteractionDataOption<unknown, R>[];
};

export type GAT_AutocompleteInteraction = GAT_InteractionBase & {
    "type": 4;
    "data": GAT_AutocompleteInteractionData;
}

export type GAT_MessageComponentInteractionData<T extends keyof GAT_MessageInteractableComponents = keyof GAT_MessageInteractableComponents> = {
    "custom_id": string;
    "component_type": typeof GAT_MessageComponentTypeMap[T],
    "values"?: string[],
    "resolved"?: GAT_ResolvedData
};

export const GAT_MessageComponentTypeMap = {
    "action_row": 1,
    "button": 2, // interactive
    "string_select": 3, // interactive
    "text_input": 4, // interactive
    "user_select": 5, // interactive
    "role_select": 6, // interactive
    "mentionable_select": 7, // interactive
    "channel_select": 8, // interactive
    "section": 9, // interactive
    "text_display": 10,
    "thumbnail": 11,
    "media_gallery": 12,
    "file": 13,
    "separator": 14,
    "container": 17,
    "label": 18,
    "file_upload": 19, // interactive
    "radio_group": 21, // interactive
    "checkbox_group": 22, // interactive
    "checkbox": 23, // interactive
    "collapsible": 24,
    "overflow_menu": 25, // interactive
    "menu_action_item": 26, // interactive
    "color_picker": 28 // interactive
} as const;

export type GAT_MessageInteractableComponents = Omit<typeof GAT_MessageComponentTypeMap,
    "action_row" | "text_display" | "thumbnail" |
    "media_gallery" | "file" | "separator" |
    "container" | "label" | "collapsible"
>;

export type GAT_MessageComponentInteraction<T extends keyof GAT_MessageInteractableComponents = keyof GAT_MessageInteractableComponents> = GAT_InteractionBase & {
    "type": 3;
    "data": GAT_MessageComponentInteractionData<T>;
}

export type GAT_ModalSubmitInteractionData = MSG_ModalSubmitData;

export type GAT_ModalSubmitInteraction = GAT_InteractionBase & {
    "type": 5;
    "data": GAT_ModalSubmitInteractionData;
}

export type GAT_Interaction = GAT_PingInteraction | GAT_ApplicationCommandInteraction | GAT_AutocompleteInteraction | GAT_MessageComponentInteraction | GAT_ModalSubmitInteraction;
export type GAT_InteractionData = GAT_ApplicationCommandInteractionData | GAT_AutocompleteInteractionData | GAT_MessageComponentInteractionData | GAT_ModalSubmitInteractionData;

export const GAT_InteractionResponseTypeMap = {
    "pong": 1,
    "message": 4,
    "defer_message": 5,
    "update_deferred_message": 6,
    "update_message": 7,
    "autocomplete": 8,
    "modal": 9,
    "launch_activity": 12,
} as const;

export type GAT_PongInteractionResponse = { "type": 1; "data"?: never };

export type GAT_MessageInteractionResponseData = Pick<MSG_CreateMessageBody, "tts" | "content" | "embeds" | "allowed_mentions" | "flags" | "components" | "attachments" | "poll">;
export type GAT_MessageInteractionResponse = { "type": 4; "data": GAT_MessageInteractionResponseData };

/** A deferred message can only set the EPHEMERAL flag (64). */
export type GAT_DeferredMessageInteractionResponse = { "type": 5; "data"?: { "flags"?: 0 | 64 } };
export type GAT_DeferredUpdateMessageInteractionResponse = { "type": 6; "data"?: never };
export type GAT_UpdateMessageInteractionResponse = { "type": 7; "data"?: GAT_MessageInteractionResponseData };

export type GAT_AutocompleteInteractionResponse = {
    "type": 8;
    "data": {
        /** Discord accepts up to 25 choices. */
        "choices": CMD_ApplicationCommandOptionChoice[];
    };
};

export type GAT_ModalInteractionResponseData = {
    "custom_id": string;
    "title": string;
    /** Discord accepts one to five top-level modal components. */
    "components": MSG_ModalComponent[];
};
export type GAT_ModalInteractionResponse = {
    "type": 9;
    "data": GAT_ModalInteractionResponseData;
};

export type GAT_LaunchActivityInteractionResponse = { "type": 12; "data"?: never };

export type GAT_ApplicationCommandInteractionResponse = GAT_MessageInteractionResponse | GAT_DeferredMessageInteractionResponse | GAT_ModalInteractionResponse | GAT_LaunchActivityInteractionResponse;

export type GAT_InteractionResponse =
    GAT_PongInteractionResponse |
    GAT_ApplicationCommandInteractionResponse |
    GAT_DeferredUpdateMessageInteractionResponse |
    GAT_UpdateMessageInteractionResponse |
    GAT_AutocompleteInteractionResponse;

export type GAT_InteractionResponseData<T extends GAT_InteractionResponse["type"]> =
    T extends 4 ? GAT_MessageInteractionResponseData :
    T extends 5 ? { "flags"?: 0 | 64 } :
    T extends 7 ? GAT_MessageInteractionResponseData :
    T extends 8 ? { "choices": CMD_ApplicationCommandOptionChoice[] } :
    T extends 9 ? GAT_ModalInteractionResponseData : null | undefined


export type GAT_InteractionCallbackResponse = {
    "interaction": Pick<GAT_InteractionBase, "id" | "type"> & {
        "activity_instance_id"?: string;
        "response_message_id"?: string;
        "response_message_loading"?: boolean;
        "response_message_ephemeral"?: boolean;
    };
    "resource"?:
    { "type": 4 | 7; "message"?: MSG_Message; "activity_instance"?: never } |
    { "type": 12; "activity_instance"?: { "id": string }; "message"?: never } |
    { "type": Exclude<GAT_InteractionResponse["type"], 4 | 7 | 12>; "message"?: never; "activity_instance"?: never };
};

export type GAT_RateLimitedData = {
    "opcode": 8;
    "retry_after": number;
    "meta": { "guild_id": string; "nonce"?: string };
};

export type GAT_DispatchEvents = {
    "INTERACTION_CREATE": [GAT_Interaction]
    "READY": [GAT_ReadyData];
    "RESUMED": [GAT_ResumedData];
    "RATE_LIMITED": [GAT_RateLimitedData];
    "APPLICATION_COMMAND_PERMISSIONS_UPDATE": [GAT_CommandPermissionsUpdateData];
    "AUTO_MODERATION_RULE_CREATE": [GLD_AutoModerationRule];
    "AUTO_MODERATION_RULE_UPDATE": [GLD_AutoModerationRule];
    "AUTO_MODERATION_RULE_DELETE": [GLD_AutoModerationRule];
    "AUTO_MODERATION_ACTION_EXECUTION": [GLD_AutoModerationActionExecutionData];
    "CHANNEL_CREATE": [CNL_GuildChannel];
    "CHANNEL_UPDATE": [CNL_Channel];
    "CHANNEL_DELETE": [CNL_Channel];
    "CHANNEL_INFO": [CNL_ChannelInfoData];
    "CHANNEL_PINS_UPDATE": [CNL_ChannelPinsUpdateData];
    "THREAD_CREATE": [CNL_ThreadCreateData];
    "THREAD_UPDATE": [CNL_Thread];
    "THREAD_DELETE": [CNL_ThreadDeleteData];
    "THREAD_LIST_SYNC": [CNL_ThreadListSyncData];
    "THREAD_MEMBER_UPDATE": [CNL_ThreadMemberUpdateData];
    "THREAD_MEMBERS_UPDATE": [CNL_ThreadMembersUpdateData];
    "ENTITLEMENT_CREATE": [GAT_Entitlement];
    "ENTITLEMENT_UPDATE": [GAT_Entitlement];
    "ENTITLEMENT_DELETE": [GAT_Entitlement];
    "GUILD_CREATE": [GLD_GuildCreateData];
    "GUILD_UPDATE": [GLD_Guild];
    "GUILD_DELETE": [GLD_GuildDeleteData];
    "GUILD_AUDIT_LOG_ENTRY_CREATE": [GLD_AuditLogEntryCreateData];
    "GUILD_BAN_ADD": [GLD_UserEventData];
    "GUILD_BAN_REMOVE": [GLD_UserEventData];
    "GUILD_EMOJIS_UPDATE": [GLD_EmojisUpdateData];
    "GUILD_STICKERS_UPDATE": [GLD_StickersUpdateData];
    "GUILD_INTEGRATIONS_UPDATE": [GLD_IntegrationsUpdateData];
    "GUILD_MEMBER_ADD": [GLD_MemberAddData];
    "GUILD_MEMBER_REMOVE": [GLD_UserEventData];
    "GUILD_MEMBER_UPDATE": [GLD_MemberUpdateData];
    "GUILD_MEMBERS_CHUNK": [GLD_MembersChunkData];
    "GUILD_ROLE_CREATE": [GLD_RoleData];
    "GUILD_ROLE_UPDATE": [GLD_RoleData];
    "GUILD_ROLE_DELETE": [GLD_RoleDeleteData];
    "GUILD_SCHEDULED_EVENT_CREATE": [GLD_ScheduledEvent];
    "GUILD_SCHEDULED_EVENT_UPDATE": [GLD_ScheduledEvent];
    "GUILD_SCHEDULED_EVENT_DELETE": [GLD_ScheduledEvent];
    "GUILD_SCHEDULED_EVENT_USER_ADD": [GLD_ScheduledEventUserData];
    "GUILD_SCHEDULED_EVENT_USER_REMOVE": [GLD_ScheduledEventUserData];
    "GUILD_SOUNDBOARD_SOUND_CREATE": [GLD_SoundboardSound];
    "GUILD_SOUNDBOARD_SOUND_UPDATE": [GLD_SoundboardSound];
    "GUILD_SOUNDBOARD_SOUND_DELETE": [GLD_SoundboardSoundDeleteData];
    "GUILD_SOUNDBOARD_SOUNDS_UPDATE": [GLD_SoundboardSoundsData];
    "SOUNDBOARD_SOUNDS": [GLD_SoundboardSoundsData];
    "INTEGRATION_CREATE": [GLD_IntegrationData];
    "INTEGRATION_UPDATE": [GLD_IntegrationData];
    "INTEGRATION_DELETE": [GLD_IntegrationDeleteData];
    "INVITE_CREATE": [CNL_InviteCreateData];
    "INVITE_DELETE": [CNL_InviteDeleteData];
    "MESSAGE_CREATE": [MSG_MessageCreateData];
    "MESSAGE_UPDATE": [MSG_MessageUpdateData];
    "MESSAGE_DELETE": [MSG_MessageDeleteData];
    "MESSAGE_DELETE_BULK": [MSG_MessageDeleteBulkData];
    "MESSAGE_REACTION_ADD": [MSG_ReactionAddData];
    "MESSAGE_REACTION_REMOVE": [MSG_ReactionRemoveData];
    "MESSAGE_REACTION_REMOVE_ALL": [MSG_ReactionRemoveAllData];
    "MESSAGE_REACTION_REMOVE_EMOJI": [MSG_ReactionRemoveEmojiData];
    "PRESENCE_UPDATE": [USR_Presence];
    "STAGE_INSTANCE_CREATE": [CNL_StageInstance];
    "STAGE_INSTANCE_UPDATE": [CNL_StageInstance];
    "STAGE_INSTANCE_DELETE": [CNL_StageInstance];
    "SUBSCRIPTION_CREATE": [GAT_Subscription];
    "SUBSCRIPTION_UPDATE": [GAT_Subscription];
    "SUBSCRIPTION_DELETE": [GAT_Subscription];
    "TYPING_START": [MSG_TypingStartData];
    "USER_UPDATE": [USR_User];
    "VOICE_CHANNEL_EFFECT_SEND": [CNL_VoiceChannelEffectSendData];
    "VOICE_CHANNEL_START_TIME_UPDATE": [CNL_VoiceChannelStartTimeUpdateData];
    "VOICE_CHANNEL_STATUS_UPDATE": [CNL_VoiceChannelStatusUpdateData];
    "VOICE_STATE_UPDATE": [CNL_VoiceState];
    "VOICE_SERVER_UPDATE": [CNL_VoiceServerUpdateData];
    "WEBHOOKS_UPDATE": [CNL_WebhooksUpdateData];
    "MESSAGE_POLL_VOTE_ADD": [MSG_PollVoteData];
    "MESSAGE_POLL_VOTE_REMOVE": [MSG_PollVoteData];
};

export type GAT_ControlEvents = {
    "HEARTBEAT": [null];
    "RECONNECT": [null];
    "INVALID_SESSION": [boolean];
    "HELLO": [{ "heartbeat_interval": number }];
    "HEARTBEAT_ACK": [null];
};

export type GAT_DispatchPayload = {
    [Event in keyof GAT_DispatchEvents]: GAT_GatewayPayload<true, GAT_DispatchEvents[Event][0], Event>;
}[keyof GAT_DispatchEvents];

export type GAT_ReceiveEvents =
    GAT_DispatchPayload |
    GAT_GatewayPayload<false, GAT_ControlEvents["HEARTBEAT"][0], 1> |
    GAT_GatewayPayload<false, GAT_ControlEvents["RECONNECT"][0], 7> |
    GAT_GatewayPayload<false, GAT_ControlEvents["INVALID_SESSION"][0], 9> |
    GAT_GatewayPayload<false, GAT_ControlEvents["HELLO"][0], 10> |
    GAT_GatewayPayload<false, GAT_ControlEvents["HEARTBEAT_ACK"][0], 11>;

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
            "limit"?: number,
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
            "guild_id": string,
            "fields": readonly CNL_ChannelInfoField[]
        }, 43> |
        // update voice state
        GAT_GatewayPayload<false, {
            "guild_id": string,
            "channel_id"?: string,
            "self_mute": boolean,
            "self_deaf": boolean
        }, 4> |
        // update presence
        GAT_GatewayPayload<false, USR_PresenceUpdatePayload, 3>>;

export type GAT_AuthenticatePayload =
    GAT_GatewayPayload<false, { "token": string; "intents": number; "properties": { "os": string; "browser": string; "device": string }; "shard": [number, number] }, 2> |
    GAT_GatewayPayload<false, { "token": string; "session_id": string; "seq": number }, 6>;
