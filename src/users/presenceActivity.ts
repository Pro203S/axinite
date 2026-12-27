import AxiniteTypeError from "../errors/AxiniteTypeError.js";
import { IncludesKeys } from "../lib/typeCheck.js";
import type { USR_PresenceUpdateActivity } from "./types.js";

export class PresenceActivity {
    private _data: Partial<USR_PresenceUpdateActivity> = {};

    constructor() { };

    

    getJSON() {
        const keys = ["name", "type"] satisfies (keyof typeof this._data)[];
        if (!IncludesKeys(this._data, keys) || !this._data.name || this._data.type == null) throw new AxiniteTypeError("Missing required properties for PresenceActivity.", {
            "need": keys
        });

        return this._data as USR_PresenceUpdateActivity;
    }
};
