import AxiniteTypeError from "../../errors/AxiniteTypeError.js";
import BitWise from "../../lib/bitwise.js";
import { IncludesKeys } from "../../lib/typeCheck.js";
import { PermissionBits } from "../../users/permissions.js";
import type { CMD_CreateGlobalApplicationCommandBody, CMD_Localizations } from "./../types.js";

export default class EntryPointCommand {
    private _body: Partial<CMD_CreateGlobalApplicationCommandBody<4>> = {};

    constructor() { this._body.type = 4; }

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
        return this;
    }

    integrationTypes(data: ("user_install" | "guild_install")[]): typeof this {
        this._body.integration_types = data.map(v => v === "user_install" ? 1 : 0);
        return this;
    }

    contexts(data: ("guild" | "bot_dm" | "private_channel")[]): typeof this {
        this._body.contexts = data.map(v => v === "guild" ? 0 : v === "bot_dm" ? 1 : 2);
        return this;
    }

    handler(data: "app_handler" | "discord_launch_activity"): typeof this {
        this._body.handler = data === "app_handler" ? 1 : 2;
        return this;
    }

    defaultMemberPermissions(permissions: (keyof typeof PermissionBits)[]) {
        this._body.default_member_permissions = BitWise.combine(permissions.map(v => PermissionBits[v]), 0n).toString();
        return this;
    }

    getJSON(): CMD_CreateGlobalApplicationCommandBody<4> {
        const keys = ["name", "description", "handler"] satisfies (keyof typeof this._body)[];
        if (!IncludesKeys(this._body, keys)) throw new AxiniteTypeError(`Missing required properties for ${this.constructor.name}.`, {
            "need": keys
        });

        return this._body as CMD_CreateGlobalApplicationCommandBody<4>;
    }
}
