import AxiniteTypeError from "../../errors/AxiniteTypeError.js";
import { IncludesKeys } from "../../lib/typeCheck.js";
import type { USR_Activity } from "../types.js";

export class PresenceEmoji {
    private _data: Partial<NonNullable<USR_Activity["emoji"]>> = {};

    constructor() { };

    name(data: string) {
        this._data.name = data;
        return this;
    }

    id(data: string) {
        this._data.id = data;
        return this;
    }

    animated(bool?: boolean) {
        this._data.animated = bool ?? true;
        return this;
    }

    getJSON() {
        const keys = ["name"] satisfies (keyof typeof this._data)[];
        if (!IncludesKeys(this._data, keys) || !this._data.name) throw new AxiniteTypeError("Missing required properties for PresenceActivity's emoji.", {
            "need": keys
        });

        return this._data as NonNullable<USR_Activity["emoji"]>;
    }
}
