import AxiniteTypeError from "../errors/AxiniteTypeError.js";
import type { CNL_ChannelType } from "../channels/types.js";
import { CMD_ApplicationCommandOptionMap, type CMD_ApplicationCommandOption, type CMD_ApplicationCommandOptionChoice, type CMD_ApplicationCommandOptionName, type CMD_ApplicationCommandOptionType, type CMD_ApplicationCommandParameter, type CMD_ApplicationCommandSubcommand, type CMD_AttachmentFileType, type CMD_Localizations } from "./types.js";

type CMD_ParameterType = Exclude<CMD_ApplicationCommandOptionName, "sub_command" | "sub_command_group">;
type CMD_ChoiceValue<Type extends CMD_ApplicationCommandOptionName> = Type extends "string" ? string : Type extends "integer" | "number" ? number : never;
type CMD_NestedOption<Type extends CMD_ApplicationCommandOptionName> =
    Type extends "sub_command" ? CMD_ApplicationCommandParameter | ApplicationCommandOption<CMD_ParameterType> :
    Type extends "sub_command_group" ? CMD_ApplicationCommandSubcommand | ApplicationCommandOption<"sub_command"> : never;

export default class ApplicationCommandOption<Type extends CMD_ApplicationCommandOptionName = CMD_ApplicationCommandOptionName> {
    private readonly _body: {
        "name"?: string;
        "name_localizations"?: CMD_Localizations;
        "description"?: string;
        "description_localizations"?: CMD_Localizations;
        "required"?: boolean;
        "choices"?: CMD_ApplicationCommandOptionChoice[];
        "autocomplete"?: boolean;
        "options"?: CMD_ApplicationCommandOption[];
        "min_length"?: number;
        "max_length"?: number;
        "min_value"?: number;
        "max_value"?: number;
        "channel_types"?: CNL_ChannelType[];
        "file_types"?: CMD_AttachmentFileType[];
    } = {};

    constructor(private readonly _type: Type) {
        if (!Object.hasOwn(CMD_ApplicationCommandOptionMap, _type)) throw new AxiniteTypeError(`Unknown command option type ${_type}.`);
    }

    name(name: string): this;
    name(localizations: CMD_Localizations): this;
    name(data: string | CMD_Localizations): this {
        if (typeof data === "string") {
            this._body.name = data;
        } else {
            this._body.name_localizations = data;
        }
        return this;
    }

    description(description: string): this;
    description(localizations: CMD_Localizations): this;
    description(data: string | CMD_Localizations): this {
        if (typeof data === "string") {
            this._body.description = data;
        } else {
            this._body.description_localizations = data;
        }
        return this;
    }

    required(this: ApplicationCommandOption<CMD_ParameterType>, required?: boolean): this;
    required(required = true): this {
        if (this._type === "sub_command" || this._type === "sub_command_group") throw new AxiniteTypeError("Subcommands and subcommand groups cannot be marked as required.");
        this._body.required = required;
        return this;
    }

    choice(...choices: CMD_ApplicationCommandOptionChoice<CMD_ChoiceValue<Type>>[]): this {
        this.assertType("string", "integer", "number");
        if (this._body.autocomplete) throw new AxiniteTypeError("Choices cannot be added when autocomplete is enabled.");
        for (const choice of choices) {
            if (typeof choice.value !== (this._type === "string" ? "string" : "number")) throw new AxiniteTypeError(`Invalid choice value for command option type ${this._type}.`);
            this._body.choices = [...(this._body.choices ?? []), choice];
        }

        return this;
    }

    autocomplete(this: ApplicationCommandOption<"string" | "integer" | "number">, enabled?: boolean): this;
    autocomplete(enabled = true): this {
        this.assertType("string", "integer", "number");
        if (enabled && this._body.choices) throw new AxiniteTypeError("Autocomplete cannot be enabled when choices are present.");
        this._body.autocomplete = enabled;
        return this;
    }

    minLength(length: Type extends "string" ? number : never): this {
        this.assertType("string");
        this._body.min_length = length;
        return this;
    }

    maxLength(length: Type extends "string" ? number : never): this {
        this.assertType("string");
        this._body.max_length = length;
        return this;
    }

    minValue(value: Type extends "integer" | "number" ? number : never): this {
        this.assertType("integer", "number");
        this._body.min_value = value;
        return this;
    }

    maxValue(value: Type extends "integer" | "number" ? number : never): this {
        this.assertType("integer", "number");
        this._body.max_value = value;
        return this;
    }

    channelTypes(channelTypes: Type extends "channel" ? CNL_ChannelType[] : never): this {
        this.assertType("channel");
        this._body.channel_types = channelTypes;
        return this;
    }

    fileTypes(fileTypes: Type extends "attachment" ? CMD_AttachmentFileType[] : never): this {
        this.assertType("attachment");
        this._body.file_types = fileTypes;
        return this;
    }

    option(option: CMD_NestedOption<Type>): this;
    option(option: CMD_ApplicationCommandOption | ApplicationCommandOption): this {
        this.assertType("sub_command", "sub_command_group");
        const data = option instanceof ApplicationCommandOption ? option.getJSON() : option;
        if (this._type === "sub_command" && (data.type === CMD_ApplicationCommandOptionMap.sub_command || data.type === CMD_ApplicationCommandOptionMap.sub_command_group)) throw new AxiniteTypeError("Subcommands can only contain parameters.");
        if (this._type === "sub_command_group" && data.type !== CMD_ApplicationCommandOptionMap.sub_command) throw new AxiniteTypeError("Subcommand groups can only contain subcommands.");
        this._body.options = [...(this._body.options ?? []), data];
        return this;
    }

    getJSON(): CMD_ApplicationCommandOption & { "type": (typeof CMD_ApplicationCommandOptionMap)[Type] } {
        const { name, description } = this._body;
        if (!name || !description) throw new AxiniteTypeError("Command options require a name and description.");
        return { ...this._body, name, description, "type": CMD_ApplicationCommandOptionMap[this._type] } as CMD_ApplicationCommandOption & { "type": (typeof CMD_ApplicationCommandOptionMap)[Type] };
    }

    private assertType(...types: CMD_ApplicationCommandOptionName[]): void {
        if (!types.includes(this._type)) throw new AxiniteTypeError(`Command option type ${this._type} does not support this setting.`);
    }
}
