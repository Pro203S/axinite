import type { GAT_AutocompleteInteraction, GAT_ChatInputCommandInteraction, GAT_CommandInteractionData, GAT_CommandOption, GAT_CommandPermissionsUpdateData, GAT_Interaction, GAT_ResolvedData } from "../api/gateway.js";
import type { CNL_ChannelType } from "../channels/types.js";
import type { MSG_CreateMessageBody } from "../messages/types.js";
import type ChatInputCommand from "./chatInput.js";
import type EntryPointCommand from "./entryPoint.js";
import type MessageContextMenuCommand from "./messageContextMenu.js";
import type UserContextMenuCommand from "./userContextMenu.js";

export type CMD_ApplicationCommandType = keyof CMD_CommandFieldsByType;
export type CMD_EntryPointCommandHandlerType = 1 | 2;
export type CMD_ApplicationIntegrationType = 0 | 1;
export type CMD_InteractionContextType = 0 | 1 | 2;

export type CMD_Locale =
    "id" | "da" | "de" | "en-GB" | "en-US" | "es-ES" | "es-419" | "fr" | "hr" | "it" | "lt" | "hu" | "nl" | "no" | "pl" | "pt-BR" |
    "ro" | "fi" | "sv-SE" | "vi" | "tr" | "cs" | "el" | "bg" | "ru" | "uk" | "hi" | "th" | "zh-CN" | "ja" | "zh-TW" | "ko";

export type CMD_Localizations = Partial<Record<CMD_Locale, string>>;

type CMD_NameFields = {
    "name": string;
    "name_localizations"?: CMD_Localizations | null;
};

export type CMD_ApplicationCommandOptionChoice<Value extends string | number = string | number> = CMD_NameFields & {
    "name_localized"?: string;
    "value": Value;
};

export type CMD_AttachmentFileType = "image" | "video" | "audio" | `.${string}`;

type CMD_OptionFields = CMD_NameFields & {
    "description": string;
    "description_localizations"?: CMD_Localizations | null;
    "name_localized"?: string;
    "description_localized"?: string;
};

type CMD_ChoiceOption<Value extends string | number> =
    { "choices"?: CMD_ApplicationCommandOptionChoice<Value>[]; "autocomplete"?: false } |
    { "choices"?: never; "autocomplete": true };

export type CMD_ApplicationCommandParameter = CMD_OptionFields & { "required"?: boolean } & (
    ({ "type": 3; "min_length"?: number; "max_length"?: number } & CMD_ChoiceOption<string>) |
    ({ "type": 4 | 10; "min_value"?: number; "max_value"?: number } & CMD_ChoiceOption<number>) |
    { "type": 5 | 6 | 8 | 9 } |
    { "type": 7; "channel_types"?: CNL_ChannelType[] } |
    { "type": 11; "file_types"?: CMD_AttachmentFileType[] }
);

export type CMD_ApplicationCommandSubcommand = CMD_OptionFields & { "type": 1; "options"?: CMD_ApplicationCommandParameter[] };
export type CMD_ApplicationCommandSubcommandGroup = CMD_OptionFields & { "type": 2; "options"?: CMD_ApplicationCommandSubcommand[] };
export type CMD_ApplicationCommandOption = CMD_ApplicationCommandParameter | CMD_ApplicationCommandSubcommand | CMD_ApplicationCommandSubcommandGroup;
export type CMD_ApplicationCommandOptionType = CMD_ApplicationCommandOption["type"];
export type CMD_ApplicationCommandOptions = CMD_ApplicationCommandParameter[] | (CMD_ApplicationCommandSubcommand | CMD_ApplicationCommandSubcommandGroup)[];

type CMD_CommandFields = CMD_NameFields & {
    "description_localizations"?: CMD_Localizations | null;
    "default_member_permissions"?: string | null;
    /** @deprecated Use default_member_permissions. */
    "default_permission"?: boolean;
    "nsfw"?: boolean;
};

type CMD_GlobalCommandFields = {
    "integration_types"?: CMD_ApplicationIntegrationType[];
    "contexts"?: CMD_InteractionContextType[] | null;
    /** @deprecated Use contexts. */
    "dm_permission"?: boolean | null;
};

type CMD_ChatInputCommandFields = { "type"?: 1; "description": string; "options"?: CMD_ApplicationCommandOptions };
type CMD_ContextMenuCommandFields<Type extends 2 | 3> = { "type": Type };
type CMD_EntryPointCommandFields = { "type": 4; "description": string; "handler"?: CMD_EntryPointCommandHandlerType };

type CMD_CommandFieldsByType = {
    1: CMD_ChatInputCommandFields;
    2: CMD_ContextMenuCommandFields<2>;
    3: CMD_ContextMenuCommandFields<3>;
    4: CMD_EntryPointCommandFields;
};

type CMD_GuildCommandType = Exclude<CMD_ApplicationCommandType, 4>;

type CMD_CreateCommandBody<Type extends CMD_ApplicationCommandType> = Type extends 2 | 3
    ? Omit<CMD_CommandFields, "description_localizations"> & CMD_CommandFieldsByType[Type]
    : CMD_CommandFields & CMD_CommandFieldsByType[Type];

export type CMD_ApplicationCommand<Type extends CMD_ApplicationCommandType = CMD_ApplicationCommandType> = Omit<CMD_CommandFields, "default_permission"> & Omit<CMD_GlobalCommandFields, "dm_permission"> & {
    "id": string;
    "application_id": string;
    "guild_id"?: string;
    "version": string;
    "name_localized"?: string;
    "description_localized"?: string;
    "default_member_permissions": string | null;
    /** @deprecated Use contexts. */
    "dm_permission"?: boolean;
    /** @deprecated Use default_member_permissions. */
    "default_permission"?: boolean | null;
} & { [K in Type]: CMD_CommandFieldsByType[K] & { "description": K extends 2 | 3 ? "" : string } }[Type];

export type CMD_ChatInputCommand = CMD_ApplicationCommand<1>;
export type CMD_UserCommand = CMD_ApplicationCommand<2>;
export type CMD_MessageCommand = CMD_ApplicationCommand<3>;
export type CMD_EntryPointCommand = CMD_ApplicationCommand<4>;

export type CMD_GetApplicationCommandsQuery = { "with_localizations"?: boolean };
export type CMD_CreateGlobalApplicationCommandBody<Type extends CMD_ApplicationCommandType = CMD_ApplicationCommandType> = CMD_CreateCommandBody<Type> & CMD_GlobalCommandFields;
export type CMD_CreateGuildApplicationCommandBody<Type extends CMD_GuildCommandType = CMD_GuildCommandType> = CMD_CreateCommandBody<Type>;

export type CMD_EditGuildApplicationCommandBody = Partial<CMD_CommandFields> & { "description"?: string; "options"?: CMD_ApplicationCommandOptions };
export type CMD_EditGlobalApplicationCommandBody = Partial<CMD_CommandFields> & CMD_GlobalCommandFields & { "description"?: string } & (
    { "options"?: CMD_ApplicationCommandOptions; "handler"?: never } |
    { "options"?: never; "handler"?: CMD_EntryPointCommandHandlerType }
);

export type CMD_BulkOverwriteGlobalApplicationCommandsBody<Type extends CMD_ApplicationCommandType = CMD_ApplicationCommandType> = (CMD_CreateGlobalApplicationCommandBody<Type> & { "id"?: string })[];
export type CMD_BulkOverwriteGuildApplicationCommandsBody<Type extends CMD_GuildCommandType = CMD_GuildCommandType> = (CMD_CreateGuildApplicationCommandBody<Type> & { "id"?: string })[];

export type CMD_GuildApplicationCommandPermissions = GAT_CommandPermissionsUpdateData;
export type CMD_ApplicationCommandPermission = CMD_GuildApplicationCommandPermissions["permissions"][number];
export type CMD_ApplicationCommandPermissionType = CMD_ApplicationCommandPermission["type"];
export type CMD_EditApplicationCommandPermissionsBody = Pick<CMD_GuildApplicationCommandPermissions, "permissions">;

export type CMD_ApplicationCommandResolvedData = GAT_ResolvedData;
export type CMD_ApplicationCommandInteractionDataOption = GAT_CommandOption;
export type CMD_ApplicationCommandInteractionData<Type extends CMD_ApplicationCommandType = CMD_ApplicationCommandType> = GAT_CommandInteractionData & { "type": Type; "version"?: string };

type CMD_InteractionFields = Omit<Extract<GAT_Interaction, { "type": 2 | 4 }>, "type" | "data">;

export type CMD_ApplicationCommandInteraction<Type extends CMD_ApplicationCommandType = CMD_ApplicationCommandType> = CMD_InteractionFields & { "type": 2; "data": CMD_ApplicationCommandInteractionData<Type> };
export type CMD_ApplicationCommandAutocompleteInteraction = CMD_InteractionFields & { "type": 4; "data": CMD_ApplicationCommandInteractionData<1> };
export type CMD_ApplicationCommandAutocompleteResponse = { "type": 8; "data": { "choices": CMD_ApplicationCommandOptionChoice[] } };
export type CMD_LaunchActivityResponse = { "type": 12; "data"?: never };

type CMD_HandlerResult = string | Pick<MSG_CreateMessageBody, "tts" | "content" | "embeds" | "allowed_mentions" | "flags" | "components" | "attachments" | "poll"> | void;

export type CMD_HandlerCallback<T extends CMD_CommandCreators> = (interaction:
    T extends ChatInputCommand ? GAT_ChatInputCommandInteraction :
    T extends UserContextMenuCommand ? GAT_CommandInteractionData<"users"> :
    T extends MessageContextMenuCommand ? GAT_CommandInteractionData<"messages"> :
    GAT_Interaction
) => CMD_HandlerReturns;
export type CMD_HandlerReturns = CMD_HandlerResult | Promise<CMD_HandlerResult>;

export type CMD_CommandCreators = ChatInputCommand | UserContextMenuCommand | MessageContextMenuCommand | EntryPointCommand;

export type CMD_HandlerOptionsReturns = any;
export type CMD_HandlerOptions<T extends CMD_CommandCreators> = T extends ChatInputCommand ? (interaction: GAT_AutocompleteInteraction) => CMD_HandlerOptionsReturns;