import AxiniteTypeError from "../../errors/AxiniteTypeError.js";
import BitWise from "../../lib/bitwise.js";
import { IncludesKeys } from "../../lib/typeCheck.js";
import { PermissionBits } from "../../users/permissions.js";
import type { CMD_CreateGlobalApplicationCommandBody, CMD_CreateGuildApplicationCommandBody, CMD_Localizations } from "./../types.js";

export default class MessageContextMenuCommand {
    private _body: Partial<typeof this.guildId extends undefined ? CMD_CreateGlobalApplicationCommandBody<3> : CMD_CreateGuildApplicationCommandBody<3>> = {};

    constructor(readonly guildId?: string) { this._body.type = 3; }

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

    nsfw(nsfw?: boolean): typeof this {
        this._body.nsfw = nsfw ?? false;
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

    defaultMemberPermissions(permissions: (keyof typeof PermissionBits)[]) {
        this._body.default_member_permissions = BitWise.combine(permissions.map(v => PermissionBits[v]), 0n).toString();
        return this;
    }

    getJSON(): typeof this.guildId extends undefined ? CMD_CreateGlobalApplicationCommandBody<3> : CMD_CreateGuildApplicationCommandBody<3> {
        const keys = ["name"] satisfies (keyof typeof this._body)[];
        if (!IncludesKeys(this._body, keys)) throw new AxiniteTypeError(`Missing required properties for ${this.constructor.name}.`, {
            "need": keys
        });

        return this._body as typeof this.guildId extends undefined ? CMD_CreateGlobalApplicationCommandBody<3> : CMD_CreateGuildApplicationCommandBody<3>;
    }
}
