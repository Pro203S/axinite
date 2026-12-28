import type { GAT_Application, GAT_ResolvedData } from "../gateway/types.js";
import type { CNL_ChannelType, CNL_Thread } from "../channels/types.js";
import type { CMD_AttachmentFileType } from "../commands/types.js";
import type { GLD_Emoji, GLD_Member, GLD_Sticker } from "../guilds/types.js";
import type { USR_User } from "../users/types.js";

export type MSG_PartialEmoji = Pick<GLD_Emoji, "id" | "name" | "animated">;
export type MSG_MessageAuthor = Pick<USR_User, "id" | "username" | "avatar"> & Partial<Omit<USR_User, "id" | "username" | "avatar">>;
export type MSG_StickerItem = Pick<GLD_Sticker, "id" | "name" | "format_type">;

export type MSG_Message = {
    "id": string;
    "channel_id": string;
    "author": MSG_MessageAuthor;
    "content": string;
    "timestamp": string;
    "edited_timestamp": string | null;
    "tts": boolean;
    "mention_everyone": boolean;
    "mentions": USR_User[];
    "mention_roles": string[];
    "mention_channels"?: { "id": string; "guild_id": string; "type": CNL_ChannelType; "name": string }[];
    "attachments": MSG_Attachment[];
    "embeds": MSG_Embed[];
    "reactions"?: MSG_Reaction[];
    "nonce"?: number | string;
    "pinned": boolean;
    "webhook_id"?: string;
    "type": number;
    "activity"?: { "type": 1 | 2 | 3 | 5 | 6; "party_id"?: string };
    "application"?: Partial<GAT_Application>;
    "application_id"?: string;
    "flags"?: number;
    "message_reference"?: MSG_MessageReference;
    "message_snapshots"?: MSG_MessageSnapshot[];
    "referenced_message"?: MSG_Message | null;
    "interaction_metadata"?: MSG_InteractionMetadata;
    "interaction"?: MSG_Interaction;
    "thread"?: CNL_Thread;
    "components"?: MSG_Component[];
    "sticker_items"?: MSG_StickerItem[];
    "stickers"?: GLD_Sticker[];
    "position"?: number;
    "role_subscription_data"?: MSG_RoleSubscriptionData;
    "resolved"?: GAT_ResolvedData;
    "poll"?: MSG_Poll;
    "call"?: { "participants": string[]; "ended_timestamp"?: string | null };
    "shared_client_theme"?: MSG_SharedClientTheme;
    "actor"?: USR_User;
};

/** JSON body for POST /channels/{channel.id}/messages or the payload_json field of a multipart request. */
export type MSG_CreateMessageBody = {
    "content"?: string;
    "nonce"?: number | string;
    "tts"?: boolean;
    "embeds"?: MSG_CreateMessageEmbed[];
    "allowed_mentions"?: MSG_AllowedMentions;
    "message_reference"?: MSG_CreateMessageReference;
    "components"?: MSG_Component[];
    "sticker_ids"?: string[];
    "attachments"?: MSG_CreateMessageAttachment[];
    "flags"?: number;
    "enforce_nonce"?: boolean;
    "poll"?: MSG_PollCreateRequest;
    "shared_client_theme"?: MSG_SharedClientTheme;
};

export type MSG_AllowedMentions = {
    "parse"?: ("roles" | "users" | "everyone")[];
    "roles"?: string[];
    "users"?: string[];
    "replied_user"?: boolean;
};

export type MSG_CreateMessageReference = Pick<MSG_MessageReference, "guild_id" | "fail_if_not_exists"> & { "message_id": string } & (
    { "type"?: 0; "channel_id"?: string } |
    { "type": 1; "channel_id": string }
);

export type MSG_CreateMessageAttachment = Pick<MSG_Attachment, "description" | "duration_secs" | "waveform"> & {
    "id": string | number;
    "filename"?: string;
    "title"?: string;
    "is_spoiler"?: boolean;
};

export type MSG_CreateMessageEmbed = Pick<MSG_Embed, "title" | "description" | "url" | "timestamp" | "color" | "fields"> & {
    "footer"?: Pick<NonNullable<MSG_Embed["footer"]>, "text" | "icon_url">;
    "image"?: Pick<MSG_EmbedImage, "url" | "description">;
    "thumbnail"?: Pick<MSG_EmbedImage, "url" | "description">;
    "author"?: Pick<NonNullable<MSG_Embed["author"]>, "name" | "url" | "icon_url">;
};

export type MSG_PollCreateRequest = Partial<Pick<MSG_Poll, "allow_multiselect" | "layout_type">> & {
    "question": { "text": string };
    "answers": { "poll_media": MSG_PollMedia }[];
    "duration"?: number;
};

export type MSG_MessageCreateData = Omit<MSG_Message, "mentions"> & {
    "guild_id"?: string;
    "member"?: Partial<GLD_Member>;
    "mentions": (USR_User & { "member"?: Partial<GLD_Member> })[];
    "channel_type"?: CNL_ChannelType;
};

export type MSG_MessageUpdateData = Pick<MSG_Message, "id" | "channel_id"> & Partial<Omit<MSG_MessageCreateData, "id" | "channel_id" | "tts">> & { "tts"?: false };
export type MSG_MessageDeleteData = { "id": string; "channel_id": string; "guild_id"?: string };
export type MSG_MessageDeleteBulkData = { "ids": string[]; "channel_id": string; "guild_id"?: string };

export type MSG_ReactionRemoveAllData = { "channel_id": string; "message_id": string; "guild_id"?: string };
export type MSG_ReactionRemoveEmojiData = MSG_ReactionRemoveAllData & { "emoji": MSG_PartialEmoji };
export type MSG_ReactionRemoveData = MSG_ReactionRemoveEmojiData & { "user_id": string; "burst": boolean; "type": 0 | 1 };
export type MSG_ReactionAddData = MSG_ReactionRemoveData & { "member"?: GLD_Member; "message_author_id"?: string; "burst_colors"?: string[] };
export type MSG_PollVoteData = MSG_ReactionRemoveAllData & { "user_id": string; "answer_id": number };

export type MSG_TypingStartData = {
    "channel_id": string;
    "guild_id"?: string;
    "user_id": string;
    "timestamp": number;
    "member"?: GLD_Member;
};

export type MSG_MessageReference = {
    "type"?: 0 | 1;
    "message_id"?: string;
    "channel_id"?: string;
    "guild_id"?: string;
    "fail_if_not_exists"?: boolean;
};

export type MSG_MessageSnapshot = {
    "message": Pick<MSG_Message, "type" | "content" | "embeds" | "attachments" | "timestamp" | "edited_timestamp" | "flags" | "mentions" | "mention_roles" | "stickers" | "sticker_items" | "components">;
};

export type MSG_Reaction = {
    "count": number;
    "count_details": { "burst": number; "normal": number };
    "me": boolean;
    "me_burst": boolean;
    "emoji": MSG_PartialEmoji;
    "burst_colors": string[];
};

export type MSG_Attachment = {
    "id": string;
    "filename": string;
    "title"?: string | null;
    "description"?: string;
    "content_type"?: string;
    "size": number;
    "url": string;
    "proxy_url": string;
    "height"?: number | null;
    "width"?: number | null;
    "placeholder"?: string;
    "placeholder_version"?: number;
    "ephemeral"?: boolean;
    "duration_secs"?: number;
    "waveform"?: string;
    "flags"?: number;
    "clip_participants"?: USR_User[];
    "clip_created_at"?: string;
    "application"?: GAT_Application | null;
};

export type MSG_Embed = {
    "title"?: string;
    "type"?: string;
    "description"?: string;
    "url"?: string;
    "timestamp"?: string;
    "color"?: number;
    "footer"?: { "text": string; "icon_url"?: string; "proxy_icon_url"?: string };
    "image"?: MSG_EmbedImage;
    "thumbnail"?: MSG_EmbedImage;
    "video"?: Partial<MSG_EmbedImage>;
    "audio"?: { "url"?: string; "proxy_url"?: string; "content_type"?: string; "description"?: string };
    "provider"?: { "name"?: string; "url"?: string };
    "author"?: { "name": string; "url"?: string; "icon_url"?: string; "proxy_icon_url"?: string };
    "fields"?: { "name": string; "value": string; "inline"?: boolean }[];
    "components"?: MSG_Component[];
    "flags"?: number;
};

export type MSG_EmbedImage = {
    "url": string;
    "proxy_url"?: string;
    "height"?: number;
    "width"?: number;
    "content_type"?: string;
    "placeholder"?: string;
    "placeholder_version"?: number;
    "description"?: string;
    "flags"?: number;
};

export type MSG_RoleSubscriptionData = {
    "role_subscription_listing_id": string;
    "tier_name": string;
    "total_months_subscribed": number;
    "is_renewal": boolean;
};

export type MSG_SharedClientTheme = {
    "colors": string[];
    "gradient_angle": number;
    "base_mix": number;
    "base_theme"?: 1 | 2 | 3 | 4 | null;
};

export type MSG_Poll = {
    "question": MSG_PollMedia;
    "answers": { "answer_id": number; "poll_media": MSG_PollMedia }[];
    "expiry": string | null;
    "allow_multiselect": boolean;
    "layout_type": 1;
    "results"?: { "is_finalized": boolean; "answer_counts": { "id": number; "count": number; "me_voted": boolean }[] };
};

export type MSG_PollMedia = { "text"?: string; "emoji"?: Partial<MSG_PartialEmoji> };

export type MSG_Interaction = {
    "id": string;
    "type": 1 | 2 | 3 | 4 | 5;
    "name": string;
    "user": USR_User;
    "member"?: Partial<GLD_Member>;
};

type MSG_InteractionMetadataBase = {
    "id": string;
    "user": USR_User;
    "authorizing_integration_owners": Record<"0" | "1", string>;
    "original_response_message_id"?: string;
};

export type MSG_CommandInteractionMetadata = MSG_InteractionMetadataBase & { "type": 2; "target_user"?: USR_User; "target_message_id"?: string };
export type MSG_ComponentInteractionMetadata = MSG_InteractionMetadataBase & { "type": 3; "interacted_message_id": string };
export type MSG_ModalInteractionMetadata = MSG_InteractionMetadataBase & { "type": 5; "triggering_interaction_metadata": MSG_CommandInteractionMetadata | MSG_ComponentInteractionMetadata };
export type MSG_InteractionMetadata = MSG_CommandInteractionMetadata | MSG_ComponentInteractionMetadata | MSG_ModalInteractionMetadata;

type MSG_ComponentBase<Type extends number> = { "type": Type; "id"?: number };

export type MSG_ActionRow = MSG_ComponentBase<1> & { "components": (MSG_Button<keyof MSG_ButtonStyleType> | MSG_Select | MSG_OverflowMenu)[] };

export const MSG_ButtonStyle = {
    "primary": 1,
    "secondary": 2,
    "success": 3,
    "danger": 4,
    "link": 5,
    "premium": 6
} as const;
export type MSG_ButtonStyleType = typeof MSG_ButtonStyle;

export type MSG_Button<Style extends keyof MSG_ButtonStyleType = keyof MSG_ButtonStyleType> = {
    [S in Style]: MSG_ComponentBase<2> & {
        "style": MSG_ButtonStyleType[S];
        "label"?: string;
        "emoji"?: Partial<MSG_PartialEmoji>;
        "disabled"?: boolean;
    } & (
        S extends "link" ? {
            "url": string;
            "custom_id"?: never;
            "sku_id"?: never;
        } : S extends "premium" ? {
            "sku_id": string;
            "custom_id"?: never;
            "url"?: never;
        } : {
            "custom_id": string;
            "url"?: never;
            "sku_id"?: never;
        }
    );
}[Style];

export type MSG_SelectType = 3 | 5 | 6 | 7 | 8;
type MSG_SelectBase = { "custom_id": string; "placeholder"?: string; "min_values"?: number; "max_values"?: number; "required"?: boolean; "disabled"?: boolean };
type MSG_SelectDefaultValue<Type extends "user" | "role" | "channel"> = { "id": string; "type": Type };

export type MSG_SelectOption = {
    "label": string;
    "value": string;
    "description"?: string;
    "emoji"?: Partial<MSG_PartialEmoji>;
    "default"?: boolean;
};

export type MSG_Select = MSG_SelectBase & (
    (MSG_ComponentBase<3> & { "options": MSG_SelectOption[] }) |
    (MSG_ComponentBase<5> & { "default_values"?: MSG_SelectDefaultValue<"user">[] }) |
    (MSG_ComponentBase<6> & { "default_values"?: MSG_SelectDefaultValue<"role">[] }) |
    (MSG_ComponentBase<7> & { "default_values"?: MSG_SelectDefaultValue<"user" | "role">[] }) |
    (MSG_ComponentBase<8> & { "default_values"?: MSG_SelectDefaultValue<"channel">[]; "channel_types"?: CNL_ChannelType[] })
);

export type MSG_Section = MSG_ComponentBase<9> & { "components": MSG_TextDisplay[]; "accessory": MSG_Button<keyof MSG_ButtonStyleType> | MSG_Thumbnail | MSG_OverflowMenu };
export type MSG_TextDisplay = MSG_ComponentBase<10> & { "content": string };
export type MSG_Thumbnail = MSG_ComponentBase<11> & { "media": MSG_UnfurledMedia; "description"?: string | null; "spoiler"?: boolean; "size"?: 0 | 1 | 2 | 3 | 4 };
export type MSG_MediaGallery = MSG_ComponentBase<12> & { "items": { "media": MSG_UnfurledMedia; "description"?: string | null; "spoiler"?: boolean }[] };
export type MSG_File = MSG_ComponentBase<13> & { "file": MSG_UnfurledMedia; "spoiler"?: boolean; "name"?: string; "size"?: number };
export type MSG_Separator = MSG_ComponentBase<14> & { "divider"?: boolean; "spacing"?: 1 | 2 };

type MSG_LayoutChild = MSG_ActionRow | MSG_TextDisplay | MSG_Section | MSG_MediaGallery | MSG_Separator | MSG_File;
export type MSG_Container = MSG_ComponentBase<17> & { "components": (MSG_LayoutChild | MSG_Collapsible)[]; "accent_color"?: number | null; "spoiler"?: boolean };
export type MSG_Collapsible = MSG_ComponentBase<24> & {
    "items": { "label": string; "description"?: string; "expanded"?: boolean; "components": MSG_LayoutChild[] }[];
};

export type MSG_OverflowMenu = MSG_ComponentBase<25> & { "groups": { "label"?: string; "components": MSG_MenuActionItem[] }[] };
export type MSG_MenuActionItem = MSG_ComponentBase<26> & {
    "custom_id"?: string;
    "label": string;
    "style"?: 1 | 2 | 3;
    "description"?: string;
    "url"?: string;
    "emoji"?: Partial<MSG_PartialEmoji>;
    "disabled"?: boolean;
};

export type MSG_Component = MSG_LayoutChild | MSG_Container | MSG_Collapsible;

type MSG_ModalInputBase<Type extends number> = MSG_ComponentBase<Type> & { "custom_id": string };
type MSG_ModalChoice = Pick<MSG_SelectOption, "label" | "value" | "description" | "default">;

type MSG_ModalInput =
    (MSG_Select & { "disabled"?: never }) |
    (MSG_ModalInputBase<4> & { "style": 1 | 2; "min_length"?: number; "max_length"?: number; "required"?: boolean; "value"?: string; "placeholder"?: string }) |
    (MSG_ModalInputBase<19> & { "min_values"?: number; "max_values"?: number; "required"?: boolean; "file_types"?: CMD_AttachmentFileType[] }) |
    (MSG_ModalInputBase<21> & { "options": MSG_ModalChoice[]; "required"?: boolean }) |
    (MSG_ModalInputBase<22> & { "options": MSG_ModalChoice[]; "min_values"?: number; "max_values"?: number; "required"?: boolean }) |
    (MSG_ModalInputBase<23> & { "default"?: boolean }) |
    (MSG_ModalInputBase<28> & { "required"?: boolean; "default"?: number });

export type MSG_ModalComponent = MSG_TextDisplay | (MSG_ComponentBase<18> & { "label": string; "description"?: string; "component": MSG_ModalInput });

export type MSG_UnfurledMedia = {
    "url": string;
    "proxy_url"?: string;
    "height"?: number | null;
    "width"?: number | null;
    "placeholder"?: string | null;
    "placeholder_version"?: number | null;
    "content_type"?: string | null;
    "flags"?: number;
    "content_scan_metadata"?: { "flags": number };
    "attachment_id"?: string;
};

export type MSG_ComponentInteractionData =
    { "custom_id": string; "component_type": 2 | 26; "id"?: number } |
    { "custom_id": string; "component_type": 3; "id": number; "values": string[] } |
    { "custom_id": string; "component_type": 5 | 6 | 7 | 8; "id": number; "values": string[]; "resolved"?: GAT_ResolvedData };

type MSG_SubmissionBase<Type extends number> = { "type": Type; "id": number; "custom_id": string };

export type MSG_ModalInputSubmission =
    (MSG_SubmissionBase<3 | 5 | 6 | 7 | 8> & { "values": string[]; "resolved"?: GAT_ResolvedData }) |
    (MSG_SubmissionBase<4> & { "value": string }) |
    (MSG_SubmissionBase<19 | 22> & { "values": string[] }) |
    (MSG_SubmissionBase<21> & { "value": string | null }) |
    (MSG_SubmissionBase<23> & { "value": boolean }) |
    (MSG_SubmissionBase<28> & { "value": number | null });

export type MSG_ModalComponentSubmission =
    MSG_ModalInputSubmission |
    { "type": 1; "id"?: number; "components": MSG_ModalInputSubmission[] } |
    { "type": 10; "id": number } |
    { "type": 18; "id": number; "component": MSG_ModalInputSubmission };

export type MSG_ModalSubmitData = {
    "custom_id": string;
    "components": MSG_ModalComponentSubmission[];
    "resolved"?: GAT_ResolvedData;
};

export type MSG_InternalAcceptables = string;
