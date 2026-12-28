import AxiniteTypeError from "../../errors/AxiniteTypeError.js";
import { IncludesKeys } from "../../lib/typeCheck.js";
import { USR_ActivityType, type USR_PresenceUpdateActivity } from "../types.js";

export default class PresenceActivity {
    private _data: Partial<USR_PresenceUpdateActivity> = {};

    constructor() { };

    name(data: string) {
        this._data.name = data;
        return this;
    }

    state(data: string) {
        this._data.state = data;
        return this;
    }

    type(data: keyof typeof USR_ActivityType) {
        this._data.type = USR_ActivityType[data];
        return this;
    }

    url(url: URL): this;
    url(url: string): this;
    url(url: URL | string) {
        if (typeof url === "string") {
            this._data.url = url;
            return this;
        }

        this._data.url = url.href;
        return this;
    }

    getJSON() {
        const keys = ["name", "type"] satisfies (keyof typeof this._data)[];
        if (!IncludesKeys(this._data, keys) || !this._data.name || this._data.type == null) throw new AxiniteTypeError(`Missing required properties for ${this.constructor.name}.`, {
            "need": keys
        });

        return this._data as USR_PresenceUpdateActivity;
    }
};
