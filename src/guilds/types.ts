import type { CNL_Channel, CNL_StageInstance, CNL_Thread, CNL_VoiceState } from "../channels/types.js";
import type { Locale } from "../types.js";
import type { USR_AvatarDecorationData, USR_Collectibles, USR_Presence, USR_User } from "../users/types.js";

export type GLD_Guild<WithCounts extends boolean = false> = {
    "id": string;
    "name": string;
    "icon": string | null;
    "icon_hash"?: string | null;
    "splash": string | null;
    "discovery_splash": string | null;
    "owner"?: boolean;
    "owner_id": string;
    "permissions"?: string;
    "region"?: string | null;
    "afk_channel_id": string | null;
    "afk_timeout": GLD_AFKTimeoutType;
    "widget_enabled"?: boolean;
    "widget_channel_id"?: string | null;
    "verification_level": GLD_VerificationLevelMapType;
    "default_message_notifications": GLD_DefaultMessageNotificationLevelType;
    "explicit_content_filter": GLD_ExplicitContentFilterLevelType;
    "roles": GLD_Role[];
    "emojis": GLD_Emoji[];
    "features": GLD_Features[];
    "mfa_level": GLD_MFALevelType;
    "application_id": string | null;
    "system_channel_id": string | null;
    "system_channel_flags": number;
    "rules_channel_id": string | null;
    "max_presences"?: number | null;
    "max_members"?: number;
    "vanity_url_code": string | null;
    "description": string | null;
    "banner": string | null;
    "premium_tier": GLD_PremiumTierType;
    "premium_subscription_count"?: number;
    "preferred_locale": string;
    "public_updates_channel_id": string | null;
    "max_video_channel_users"?: number;
    "max_stage_video_channel_users"?: number;
    "welcome_screen"?: GLD_WelcomeScreen;
    "nsfw_level": GLD_AgeRestrictionLevelType;
    "stickers"?: GLD_Sticker[];
    "premium_progress_bar_enabled": boolean;
    "safety_alerts_channel_id": string | null;
    "incidents_data": GLD_IncidentsData | null;
} & (WithCounts extends true ? {
    "approximate_member_count": number;
    "approximate_presence_count": number;
} : {
    "approximate_member_count"?: number;
    "approximate_presence_count"?: number;
});

export const GLD_DefaultMessageNotificationLevel = {
    ALL_MESSAGES: 0,
    ONLY_MENTIONS: 1
} as const;

export type GLD_DefaultMessageNotificationLevelType = (typeof GLD_DefaultMessageNotificationLevel)[keyof typeof GLD_DefaultMessageNotificationLevel];

export const GLD_ExplicitContentFilterLevel = {
    DISABLED: 0,
    MEMBERS_WITHOUT_ROLES: 1,
    ALL_MEMBERS: 2
} as const;

export type GLD_ExplicitContentFilterLevelType = (typeof GLD_ExplicitContentFilterLevel)[keyof typeof GLD_ExplicitContentFilterLevel];

export const GLD_MFALevel = {
    NONE: 0,
    ELEVATED: 1
} as const;

export type GLD_MFALevelType = (typeof GLD_MFALevel)[keyof typeof GLD_MFALevel];

export const GLD_VerificationLevelMap = {
    NONE: 0,
    LOW: 1,
    MEDIUM: 2,
    HIGH: 3,
    VERY_HIGH: 4
} as const;

export type GLD_VerificationLevelMapType = (typeof GLD_VerificationLevelMap)[keyof typeof GLD_VerificationLevelMap];

export const GLD_AgeRestrictionLevel = {
    DEFAULT: 0,
    EXPLICIT: 1,
    SAFE: 2,
    AGE_RESTRICTED: 3
} as const;

export type GLD_AgeRestrictionLevelType = (typeof GLD_AgeRestrictionLevel)[keyof typeof GLD_AgeRestrictionLevel];

export const GLD_PremiumTier = {
    NONE: 0,
    TIER_1: 1,
    TIER_2: 2,
    TIER_3: 3
} as const;

export type GLD_PremiumTierType = (typeof GLD_PremiumTier)[keyof typeof GLD_PremiumTier];

export const GLD_SystemChannelFlags = {
    SUPPRESS_JOIN_NOTIFICATIONS: 1,
    SUPPRESS_PREMIUM_SUBSCRIPTIONS: 2,
    SUPPRESS_GUILD_REMINDER_NOTIFICATIONS: 4,
    SUPPRESS_JOIN_NOTIFICATION_REPLIES: 8,
    SUPPRESS_ROLE_SUBSCRIPTION_PURCHASE_NOTIFICATIONS: 16,
    SUPPRESS_ROLE_SUBSCRIPTION_PURCHASE_NOTIFICATION_REPLIES: 32
} as const;

export const GLD_AFKTimeout = {
    "1min": 60,
    "5min": 300,
    "15min": 900,
    "30min": 1800,
    "1hr": 3600
} as const;

export type GLD_AFKTimeoutType = (typeof GLD_AFKTimeout)[keyof typeof GLD_AFKTimeout];

export type GLD_Features = "ANIMATED_BANNER" |
    "ANIMATED_ICON" |
    "APPLICATION_COMMAND_PERMISSIONS_V2" |
    "AUTO_MODERATION" |
    "BANNER" |
    "COMMUNITY" |
    "CREATOR_MONETIZABLE_PROVISIONAL" |
    "CREATOR_STORE_PAGE" |
    "DEVELOPER_SUPPORT_SERVER" |
    "DISCOVERABLE" |
    "ENHANCED_ROLE_COLORS" |
    "FEATURABLE" |
    "GUILD_TAGS" |
    "GUESTS_ENABLED" |
    "INVITES_DISABLED" |
    "INVITE_SPLASH" |
    "MEMBER_VERIFICATION_GATE_ENABLED" |
    "MORE_SOUNDBOARD" |
    "MORE_STICKERS" |
    "NEWS" |
    "PARTNERED" |
    "PREVIEW_ENABLED" |
    "PRUNE_REQUIRES_ADMIN" |
    "RAID_ALERTS_DISABLED" |
    "ROLE_ICONS" |
    "ROLE_SUBSCRIPTIONS_AVAILABLE_FOR_PURCHASE" |
    "ROLE_SUBSCRIPTIONS_ENABLED" |
    "SOUNDBOARD" |
    "TICKETED_EVENTS_ENABLED" |
    "VANITY_URL" |
    "VERIFIED" |
    "VIP_REGIONS" |
    "WELCOME_SCREEN_ENABLED";

export type GLD_Preview = {
    "id": string;
    "name": string;
    "icon"?: string;
    "splash"?: string;
    "discovery_splash"?: string;
    "emojis": GLD_Emoji[],
    "features": GLD_Features[],
    "approximate_member_count": number;
    "approximate_presence_count": number;
    "description"?: string;
    "stickers": GLD_Sticker[];
};

export type GLD_WelcomeScreen = {
    "description": string | null;
    "welcome_channels": { "channel_id": string; "description": string; "emoji_id": string | null; "emoji_name": string | null }[];
};

export type GLD_IncidentsData = {
    "invites_disabled_until": string | null;
    "dms_disabled_until": string | null;
    "dm_spam_detected_at"?: string | null;
    "raid_detected_at"?: string | null;
};

export type GLD_Role = {
    "id": string;
    "name": string;
    "color": number;
    "colors": { "primary_color": number; "secondary_color": number | null; "tertiary_color": number | null };
    "hoist": boolean;
    "icon"?: string | null;
    "unicode_emoji"?: string | null;
    "position": number;
    "permissions": string;
    "managed": boolean;
    "mentionable": boolean;
    "tags"?: GLD_RoleTags;
    "flags": number;
};

export type GLD_RoleTags = {
    "bot_id"?: string;
    "integration_id"?: string;
    "premium_subscriber"?: null;
    "subscription_listing_id"?: string;
    "available_for_purchase"?: null;
    "guild_connections"?: null;
};

export type GLD_Emoji = {
    "id": string | null;
    "name": string | null;
    "roles"?: string[];
    "user"?: USR_User;
    "require_colons"?: boolean;
    "managed"?: boolean;
    "animated"?: boolean;
    "available"?: boolean;
};

export type GLD_Sticker = {
    "id": string;
    "name": string;
    "format_type": 1 | 2 | 3 | 4;
    "pack_id"?: string;
    "description": string | null;
    "tags": string;
    "type": 1 | 2;
    "available"?: boolean;
    "guild_id"?: string;
    "user"?: USR_User;
    "sort_value"?: number;
};

export const GLD_MemberFlags = {
    DID_REJOIN: 1 << 0,
    COMPLETED_ONBOARDING: 1 << 1,
    BYPASSES_VERIFICATION: 1 << 2,
    STARTED_ONBOARDING: 1 << 3,
    IS_GUEST: 1 << 4,
    STARTED_HOME_ACTIONS: 1 << 5,
    COMPLETED_HOME_ACTIONS: 1 << 6,
    AUTOMOD_QUARANTINED_USERNAME: 1 << 7,
    DM_SETTINGS_UPSELL_ACKNOWLEDGED: 1 << 9,
    AUTOMOD_QUARANTINED_GUILD_TAG: 1 << 10,
} as const;

export type GLD_Member<StringFlag extends boolean = false> = {
    "user"?: USR_User;
    "nick"?: string | null;
    "avatar"?: string | null;
    "banner"?: string | null;
    "roles": string[];
    "joined_at": string | null;
    "premium_since"?: string | null;
    "deaf": boolean;
    "mute": boolean;
    "flags": StringFlag extends true ? (keyof typeof GLD_MemberFlags)[] : number;
    "pending"?: boolean;
    "permissions"?: string;
    "communication_disabled_until"?: string | null;
    "avatar_decoration_data"?: USR_AvatarDecorationData | null;
    "collectibles"?: USR_Collectibles | null;
};

export type GLD_UnavailableGuild = { "id": string; "unavailable": true };

export type GLD_AvailableGuildCreateData = GLD_Guild & {
    "unavailable"?: false;
    "joined_at": string;
    "large": boolean;
    "member_count": number;
    "voice_states": Omit<CNL_VoiceState, "guild_id">[];
    "members": GLD_Member[];
    "channels": CNL_Channel[];
    "threads": CNL_Thread[];
    "presences": (Pick<USR_Presence, "user"> & Partial<Omit<USR_Presence, "user">>)[];
    "stage_instances": CNL_StageInstance[];
    "guild_scheduled_events": GLD_ScheduledEvent[];
    "soundboard_sounds": GLD_SoundboardSound[];
};

export type GLD_GuildCreateData = GLD_AvailableGuildCreateData | GLD_UnavailableGuild;
export type GLD_GuildDeleteData = { "id": string; "unavailable"?: boolean };

export type GLD_UserEventData = { "guild_id": string; "user": USR_User };
export type GLD_EmojisUpdateData = { "guild_id": string; "emojis": GLD_Emoji[] };
export type GLD_StickersUpdateData = { "guild_id": string; "stickers": GLD_Sticker[] };
export type GLD_IntegrationsUpdateData = { "guild_id": string };
export type GLD_MemberAddData = GLD_Member & GLD_UserEventData;
export type GLD_MemberUpdateData = GLD_UserEventData & {
    "roles": string[];
    "nick"?: string | null;
    "avatar": string | null;
    "banner": string | null;
    "joined_at": string | null;
    "premium_since"?: string | null;
    "deaf"?: boolean;
    "mute"?: boolean;
    "pending"?: boolean;
    "communication_disabled_until"?: string | null;
    "avatar_decoration_data"?: USR_AvatarDecorationData | null;
    "collectibles"?: USR_Collectibles | null;
};

export type GLD_MembersChunkData = {
    "guild_id": string;
    "members": GLD_Member[];
    "chunk_index": number;
    "chunk_count": number;
    "not_found"?: string[];
    "presences"?: USR_Presence[];
    "nonce"?: string;
};

export type GLD_RoleData = { "guild_id": string; "role": GLD_Role };
export type GLD_RoleDeleteData = { "guild_id": string; "role_id": string };

export type GLD_ScheduledEvent = {
    "id": string;
    "guild_id": string;
    "channel_id": string | null;
    "creator_id"?: string | null;
    "name": string;
    "description"?: string | null;
    "scheduled_start_time": string;
    "scheduled_end_time": string | null;
    "privacy_level": 2;
    "status": 1 | 2 | 3 | 4;
    "entity_type": 1 | 2 | 3;
    "entity_id": string | null;
    "entity_metadata": { "location"?: string } | null;
    "creator"?: USR_User;
    "user_count"?: number;
    "image"?: string | null;
    "recurrence_rule": GLD_ScheduledEventRecurrenceRule | null;
};

export type GLD_ScheduledEventWeekday = 0 | 1 | 2 | 3 | 4 | 5 | 6;

export type GLD_ScheduledEventRecurrenceRule = {
    "start": string;
    "end": string | null;
    "frequency": 0 | 1 | 2 | 3;
    "interval": number;
    "by_weekday": GLD_ScheduledEventWeekday[] | null;
    "by_n_weekday": { "n": 1 | 2 | 3 | 4 | 5; "day": GLD_ScheduledEventWeekday }[] | null;
    "by_month": (1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12)[] | null;
    "by_month_day": number[] | null;
    "by_year_day": number[] | null;
    "count": number | null;
};

export type GLD_ScheduledEventUserData = { "guild_scheduled_event_id": string; "user_id": string; "guild_id": string };

export type GLD_SoundboardSound = {
    "name": string;
    "sound_id": string;
    "volume": number;
    "emoji_id": string | null;
    "emoji_name": string | null;
    "guild_id"?: string;
    "available": boolean;
    "user"?: USR_User;
};

export type GLD_SoundboardSoundDeleteData = { "sound_id": string; "guild_id": string };
export type GLD_SoundboardSoundsData = { "guild_id": string; "soundboard_sounds": GLD_SoundboardSound[] };

export const GLD_IntegrationExpireBehavior = {
    "REMOVE_ROLE": 0,
    "KICK": 1
} as const;

export type GLD_IntegrationExpireBehaviorType = (typeof GLD_IntegrationExpireBehavior)[keyof typeof GLD_IntegrationExpireBehavior];

export type GLD_Integration = {
    "id": string;
    "name": string;
    "type": "twitch" | "youtube" | "discord" | "guild_subscription";
    "enabled": boolean;
    "syncing"?: boolean;
    "role_id"?: string;
    "enable_emoticons"?: boolean;
    "expire_behavior"?: GLD_IntegrationExpireBehaviorType;
    "expire_grace_period"?: number;
    "user"?: USR_User;
    "account": { "id": string; "name": string };
    "synced_at"?: string;
    "subscriber_count"?: number;
    "revoked"?: boolean;
    "application"?: { "id": string; "name": string; "icon": string | null; "description": string; "bot"?: USR_User };
    /** https://docs.discord.com/developers/topics/oauth2#shared-resources-oauth2-scopes */
    "scopes"?: string[];
};

export type GLD_IntegrationData = Omit<GLD_Integration, "user"> & { "guild_id": string };
export type GLD_IntegrationDeleteData = { "id": string; "guild_id": string; "application_id"?: string };

export type GLD_AutoModerationTriggerType = 1 | 3 | 4 | 5 | 6;

export type GLD_AutoModerationTriggerMetadata = {
    "keyword_filter"?: string[];
    "regex_patterns"?: string[];
    "presets"?: (1 | 2 | 3)[];
    "allow_list"?: string[];
    "mention_total_limit"?: number;
    "mention_raid_protection_enabled"?: boolean;
};

export type GLD_AutoModerationAction =
    { "type": 1; "metadata"?: { "custom_message"?: string | null } } |
    { "type": 2; "metadata": { "channel_id": string } } |
    { "type": 3; "metadata": { "duration_seconds": number } } |
    { "type": 4; "metadata"?: Record<string, never> };

export type GLD_AutoModerationRule = {
    "id": string;
    "guild_id": string;
    "name": string;
    "creator_id": string;
    "event_type": 1 | 2;
    "trigger_type": GLD_AutoModerationTriggerType;
    "trigger_metadata": GLD_AutoModerationTriggerMetadata;
    "actions": GLD_AutoModerationAction[];
    "enabled": boolean;
    "exempt_roles": string[];
    "exempt_channels": string[];
};

export type GLD_AutoModerationActionExecutionData = {
    "guild_id": string;
    "action": GLD_AutoModerationAction;
    "rule_id": string;
    "rule_trigger_type": GLD_AutoModerationTriggerType;
    "user_id": string;
    "channel_id"?: string;
    "message_id"?: string;
    "alert_system_message_id"?: string;
    "content"?: string;
    "matched_keyword": string | null;
    "matched_content"?: string | null;
};

export type GLD_AuditLogEntry = {
    "target_id": string | null;
    "changes"?: GLD_AuditLogChange[];
    "user_id": string | null;
    "id": string;
    "action_type": number;
    "options"?: GLD_AuditLogOptions;
    "reason"?: string;
};

export type GLD_AuditLogChange = {
    "key": string;
    "new_value"?: GLD_AuditLogValue;
    "old_value"?: GLD_AuditLogValue;
};

export type GLD_AuditLogValue = string | number | boolean | null | GLD_AuditLogValue[] | { [key: string]: GLD_AuditLogValue };

export type GLD_AuditLogOptions = {
    "application_id"?: string;
    "auto_moderation_rule_name"?: string;
    "auto_moderation_rule_trigger_type"?: string;
    "channel_id"?: string;
    "count"?: string;
    "delete_member_days"?: string;
    "id"?: string;
    "members_removed"?: string;
    "message_id"?: string;
    "role_name"?: string;
    "type"?: string;
    "integration_type"?: string;
    "status"?: string;
};

export type GLD_AuditLogEntryCreateData = GLD_AuditLogEntry & { "guild_id": string };

export type GLD_GuildModifyData<IsParameter extends boolean = false> = Partial<{
    "name": string,
    "region": string,
    "verification_level": IsParameter extends true ? keyof typeof GLD_VerificationLevelMap : GLD_VerificationLevelMapType,
    "default_message_notifications": IsParameter extends true ? keyof typeof GLD_DefaultMessageNotificationLevel : GLD_DefaultMessageNotificationLevelType,
    "explicit_content_filter": IsParameter extends true ? keyof typeof GLD_ExplicitContentFilterLevel : GLD_ExplicitContentFilterLevelType,
    "afk_channel_id": string,
    "afk_timeout": IsParameter extends true ? keyof typeof GLD_AFKTimeout : GLD_AFKTimeoutType,
    "icon": string,
    "splash": string,
    "discovert_splash": string,
    "banner": string,
    "system_channel_id": string,
    "system_channel_flags": IsParameter extends true ? keyof typeof GLD_SystemChannelFlags : number,
    "rules_channel_id": string,
    "public_updates_channel_id": string,
    "preferred_locale": Locale,
    "features": GLD_Features[],
    "description": string,
    "premium_progress_bar_enabled": boolean,
    "safety_alerts_channel_id": string
}>;

export type GLD_MemberBan = {
    "reason": string,
    "user": USR_User
};

export type GLD_MemberBulkBanResponse = {
    "banned_users": string[],
    "failed_users": string[]
};

export type GLD_Prune<T = number> = {
    "pruned": T
};

export type GLD_WidgetSettings = {
    "enabled": boolean,
    "channel_id": string
};

export type GLD_Widget = {
    "id": string,
    "name": string,
    "instant_invite": string | null,
    "channels": Partial<CNL_Channel>[],
    "members": Partial<GLD_Member>[],
    "presence_count": number
};

export type GLD_VanityURL = {
    "code": string | null,
    "uses": number
}