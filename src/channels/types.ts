import type { GAT_Application } from "../gateway/types.js";
import type { GLD_Emoji, GLD_Member } from "../guilds/types.js";
import type { USR_Presence, USR_User } from "../users/types.js";

export type CNL_ChannelType = 0 | 1 | 2 | 3 | 4 | 5 | 10 | 11 | 12 | 13 | 14 | 15 | 16;

export type CNL_Channel = {
    "id": string;
    "type": CNL_ChannelType;
    "guild_id"?: string;
    "position"?: number;
    "permission_overwrites"?: CNL_PermissionOverwrite[];
    "name"?: string | null;
    "topic"?: string | null;
    "nsfw"?: boolean;
    "last_message_id"?: string | null;
    "bitrate"?: number;
    "user_limit"?: number;
    "rate_limit_per_user"?: number;
    "recipients"?: USR_User[];
    "icon"?: string | null;
    "owner_id"?: string;
    "application_id"?: string | null;
    "managed"?: boolean;
    "parent_id"?: string | null;
    "last_pin_timestamp"?: string | null;
    "rtc_region"?: string | null;
    "video_quality_mode"?: 1 | 2;
    "message_count"?: number;
    "member_count"?: number;
    "thread_metadata"?: CNL_ThreadMetadata;
    "member"?: CNL_ThreadMember;
    "default_auto_archive_duration"?: CNL_AutoArchiveDuration;
    "permissions"?: string;
    "app_permissions"?: string;
    "flags"?: number;
    "total_message_sent"?: number;
    "available_tags"?: CNL_ForumTag[];
    "applied_tags"?: string[];
    "default_reaction_emoji"?: CNL_DefaultReaction | null;
    "default_thread_rate_limit_per_user"?: number;
    "default_sort_order"?: 0 | 1 | null;
    "default_forum_layout"?: 0 | 1 | 2;
};

export type CNL_GuildChannel = CNL_Channel & { "guild_id": string };
export type CNL_ResolvedChannel = Pick<CNL_Channel, "id" | "name" | "type" | "permissions" | "app_permissions" | "last_message_id" | "last_pin_timestamp" | "nsfw" | "parent_id" | "guild_id" | "flags" | "rate_limit_per_user" | "topic" | "position" | "thread_metadata">;
export type CNL_ThreadType = 10 | 11 | 12;
export type CNL_AutoArchiveDuration = 60 | 1440 | 4320 | 10080;

export type CNL_PermissionOverwrite = {
    "id": string;
    "type": 0 | 1;
    "allow": string;
    "deny": string;
};

export type CNL_ThreadMetadata = {
    "archived": boolean;
    "auto_archive_duration": CNL_AutoArchiveDuration;
    "archive_timestamp": string;
    "locked": boolean;
    "invitable"?: boolean;
    "create_timestamp"?: string | null;
};

export type CNL_ThreadMember = {
    "id"?: string;
    "user_id"?: string;
    "join_timestamp": string;
    "flags": number;
    "member"?: GLD_Member;
};

export type CNL_ForumTag = {
    "id": string;
    "name": string;
    "moderated": boolean;
    "emoji_id": string | null;
    "emoji_name": string | null;
};

export type CNL_DefaultReaction = Pick<CNL_ForumTag, "emoji_id" | "emoji_name">;

export type CNL_Thread = CNL_Channel & { "type": CNL_ThreadType; "thread_metadata": CNL_ThreadMetadata };
export type CNL_ThreadCreateData = CNL_Thread & { "newly_created"?: boolean };
export type CNL_ThreadDeleteData = Pick<CNL_Thread, "id" | "type"> & { "guild_id": string; "parent_id": string };

export type CNL_ThreadListSyncData = {
    "guild_id": string;
    "channel_ids"?: string[];
    "threads": CNL_Thread[];
    "members": CNL_ThreadMember[];
};

export type CNL_ThreadMemberUpdateData = CNL_ThreadMember & { "guild_id": string };

export type CNL_ThreadMembersUpdateData = {
    "id": string;
    "guild_id": string;
    "member_count": number;
    "added_members"?: (CNL_ThreadMember & { "member": GLD_Member; "presence": USR_Presence | null })[];
    "removed_member_ids"?: string[];
};

type CNL_ChannelInfoFields = {
    "status"?: string | null;
    "voice_start_time"?: number | null;
};

export type CNL_ChannelInfoField = keyof CNL_ChannelInfoFields;

export type CNL_ChannelInfoData<Fields extends readonly CNL_ChannelInfoField[] = readonly CNL_ChannelInfoField[]> = {
    "guild_id": string;
    "channels": ({ "id": string } & Pick<CNL_ChannelInfoFields, Fields[number]>)[];
};

export type CNL_ChannelPinsUpdateData = {
    "guild_id"?: string;
    "channel_id": string;
    "last_pin_timestamp"?: string | null;
};

export type CNL_InviteDeleteData = {
    "channel_id": string;
    "guild_id"?: string;
    "code": string;
};

export type CNL_InviteCreateData = CNL_InviteDeleteData & {
    "created_at": string;
    "inviter"?: USR_User;
    "max_age": number;
    "max_uses": number;
    "target_type"?: 1 | 2;
    "target_user"?: USR_User;
    "target_application"?: Partial<GAT_Application>;
    "temporary": boolean;
    "uses": number;
    "expires_at": string | null;
    "role_ids"?: string[];
};

export type CNL_StageInstance = {
    "id": string;
    "guild_id": string;
    "channel_id": string;
    "topic": string;
    "privacy_level": 1 | 2;
    "discoverable_disabled": boolean;
    "guild_scheduled_event_id": string | null;
};

export type CNL_VoiceState = {
    "guild_id"?: string;
    "channel_id": string | null;
    "user_id": string;
    "member"?: GLD_Member;
    "session_id": string;
    "deaf": boolean;
    "mute": boolean;
    "self_deaf": boolean;
    "self_mute": boolean;
    "self_stream"?: boolean;
    "self_video": boolean;
    "suppress": boolean;
    "request_to_speak_timestamp": string | null;
};

export type CNL_VoiceChannelEffectSendData = {
    "channel_id": string;
    "guild_id": string;
    "user_id": string;
    "emoji"?: GLD_Emoji | null;
    "animation_type"?: 0 | 1 | null;
    "animation_id"?: number;
    "sound_id"?: string | number;
    "sound_volume"?: number;
};

export type CNL_VoiceChannelStartTimeUpdateData = { "id": string; "guild_id": string; "voice_start_time"?: number | null };
export type CNL_VoiceChannelStatusUpdateData = { "id": string; "guild_id": string; "status": string | null };
export type CNL_VoiceServerUpdateData = { "token": string; "guild_id": string; "endpoint": string | null };
export type CNL_WebhooksUpdateData = { "guild_id": string; "channel_id": string };
