import type { OptionalBy } from "../types.js";

export type USR_User = {
    "id": string;
    "username": string;
    "discriminator": string;
    "global_name": string | null;
    "avatar": string | null;
    "bot"?: boolean;
    "system"?: boolean;
    "mfa_enabled"?: boolean;
    "banner"?: string | null;
    "accent_color"?: number | null;
    "locale"?: string;
    "verified"?: boolean;
    "email"?: string | null;
    "flags"?: number;
    "premium_type"?: 0 | 1 | 2 | 3;
    "public_flags"?: number;
    "avatar_decoration_data"?: USR_AvatarDecorationData | null;
    "collectibles"?: USR_Collectibles | null;
    "primary_guild"?: USR_PrimaryGuild | null;
};

export type USR_AvatarDecorationData = {
    "asset": string;
    "sku_id": string;
};

export type USR_Collectibles = {
    "nameplate"?: { "sku_id": string; "asset": string; "label": string; "palette": string };
};

export type USR_PrimaryGuild = {
    "identity_guild_id": string | null;
    "identity_enabled": boolean | null;
    "tag": string | null;
    "badge": string | null;
};

export type USR_PresenceStatus = "online" | "idle" | "dnd" | "offline";

export type USR_Presence = {
    "user": Pick<USR_User, "id"> & Partial<Omit<USR_User, "id">>;
    "guild_id": string;
    "status": USR_PresenceStatus;
    "activities": USR_Activity[];
    "client_status": Partial<Record<"desktop" | "mobile" | "web" | "vr", Exclude<USR_PresenceStatus, "offline">>>;
};

export type USR_PresenceUpdateActivity = OptionalBy<USR_Activity, "created_at">;

export type USR_PresenceUpdateData = {
    "since"?: number | null,
    "activities": USR_PresenceUpdateActivity[],
    "status": USR_PresenceStatus,
    "afk": boolean
};

export type USR_PresenceUpdatePayload = Omit<USR_PresenceUpdateData, "since" | "activities"> & {
    "since": number | null;
    "activities": Pick<USR_Activity, "name" | "type" | "url" | "state">[];
};

export const USR_ActivityType = {
    "Playing": 0,
    "Streaming": 1,
    "Listening": 2,
    "Watching": 3,
    "Custom": 4,
    "Competing": 5
} as const;

export type USR_ActivityTypeType = (typeof USR_ActivityType)[keyof typeof USR_ActivityType];

export const USR_ActivityStatusDisplayType = {
    /** Listening to Spotify */
    "Name": 0,
    /** Listening to Rick Astley */
    "State": 1,
    /** Listening to Never Gonna Give You Up */
    "Details": 2
} as const;

export type USR_ActivityStatusDisplayTypeType = (typeof USR_ActivityStatusDisplayType)[keyof typeof USR_ActivityStatusDisplayType];

export type USR_Activity = {
    "name": string;
    "type": USR_ActivityTypeType;
    "url"?: string | null;
    "created_at": number;
    "timestamps"?: { "start"?: number; "end"?: number };
    "application_id"?: string;
    "status_display_type"?: 0 | 1 | 2 | null;
    "details"?: string | null;
    "details_url"?: string | null;
    "state"?: string | null;
    "state_url"?: string | null;
    "emoji"?: { "name": string; "id"?: string; "animated"?: boolean } | null;
    "party"?: { "id"?: string; "size"?: [number, number] };
    "assets"?: USR_ActivityAssets;
    "secrets"?: { "join"?: string; "spectate"?: string; "match"?: string };
    "instance"?: boolean;
    "flags"?: number;
    "buttons"?: string[];
};

export type USR_ActivityAssets = {
    "large_image"?: string;
    "large_text"?: string;
    "large_url"?: string;
    "small_image"?: string;
    "small_text"?: string;
    "small_url"?: string;
    "invite_cover_image"?: string;
};
