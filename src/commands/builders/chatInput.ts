import AxiniteTypeError from "../../errors/AxiniteTypeError.js";
import BitWise from "../../lib/bitwise.js";
import { IncludesKeys } from "../../lib/typeCheck.js";
import type { USR_PresenceUpdateData } from "../../users/types.js";
import ApplicationCommandOption from "./../option.js";
import { PermissionBits } from "../../users/permissions.js";
import type { CMD_ApplicationCommandOption, CMD_ApplicationCommandOptionName, CMD_ApplicationCommandSubcommand, CMD_ApplicationCommandSubcommandGroup, CMD_CreateGlobalApplicationCommandBody, CMD_CreateGuildApplicationCommandBody, CMD_Localizations } from "./../types.js";

function isSubcommandOrGroup(option: CMD_ApplicationCommandOption): option is CMD_ApplicationCommandSubcommand | CMD_ApplicationCommandSubcommandGroup {
    return option.type === 1 || option.type === 2;
}

export default class ChatInputCommand {
    private _body: Partial<typeof this.guildId extends undefined ? CMD_CreateGlobalApplicationCommandBody<1> : CMD_CreateGuildApplicationCommandBody<1>> = {};

    constructor(readonly guildId?: string) { }

    name(name: string): typeof this;
    name(localizations: CMD_Localizations): typeof this;
    name(data: CMD_Localizations | string) {
        if (typeof data === "string") {
            this._body.name = data;
            return this;
        }

        this._body.name_localizations = data;
        return this;
    }

    description(description: string): typeof this;
    description(localizations: CMD_Localizations): typeof this;
    description(data: CMD_Localizations | string) {
        if (typeof data === "string") {
            this._body.description = data;
            return this;
        }

        this._body.description_localizations = data;
        return this;
    }

    nsfw(nsfw?: boolean): typeof this {
        this._body.nsfw = nsfw ?? false;
        this._body.default_member_permissions
        return this;
    }

    defaultMemberPermissions(permissions: (keyof typeof PermissionBits)[]) {
        this._body.default_member_permissions = BitWise.combine(permissions.map(v => PermissionBits[v]), 0n).toString();
        return this;
    }

    integrationTypes(data: ("user_install" | "guild_install")[]): typeof this {
        //@ts-ignore 난 나를 믿어
        this._body.integration_types = data.map(v => v === "user_install" ? 1 : 0);
        return this;
    }

    contexts(data: ("guild" | "bot_dm" | "private_channel")[]): typeof this {
        //@ts-ignore 난 나를 믿어
        this._body.contexts = data.map(v => v === "guild" ? 0 : v === "bot_dm" ? 1 : 2);
        return this;
    }

    option<Type extends CMD_ApplicationCommandOptionName>(type: Type, option: (option: ApplicationCommandOption<Type>) => ApplicationCommandOption<Type>): this {
        const data = option(new ApplicationCommandOption(type)).getJSON();
        const options: readonly CMD_ApplicationCommandOption[] = this._body.options ?? [];
        if (isSubcommandOrGroup(data)) {
            if (options.every(isSubcommandOrGroup)) {
                this._body.options = [...options, data];
                return this;
            }
        } else if (options.every(current => !isSubcommandOrGroup(current))) {
            this._body.options = [...options, data];
            return this;
        }

        throw new AxiniteTypeError("Command options cannot mix parameters with subcommands or subcommand groups.");
    }

    getJSON(): typeof this.guildId extends undefined ? CMD_CreateGlobalApplicationCommandBody<1> : CMD_CreateGuildApplicationCommandBody<1> {
        const keys = ["name", "description"] satisfies (keyof typeof this._body)[];
        if (!IncludesKeys(this._body, keys)) throw new AxiniteTypeError(`Missing required properties for ${this.constructor.name}.`, {
            "need": keys
        });

        return this._body as typeof this.guildId extends undefined ? CMD_CreateGlobalApplicationCommandBody<1> : CMD_CreateGuildApplicationCommandBody<1>;
    }
}
