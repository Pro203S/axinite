import AxiniteTypeError from "../../errors/AxiniteTypeError.js";
import { IncludesKeys } from "../../lib/typeCheck.js";
import PresenceActivity from "./presenceActivity.js";
import type { USR_PresenceStatus, USR_PresenceUpdateActivity, USR_PresenceUpdateData } from "../types.js";

export default class Presence {
    private _data: Partial<USR_PresenceUpdateData> = {};

    constructor() { };

    afk(status: boolean = true) {
        this._data.afk = status;
        return this;
    }

    since(date: Date): this;
    /** in milliseconds */
    since(unix: number): this;
    since(data: null): this;
    since(data: Date | number | null) {
        if (typeof data === "number") {
            this._data.since = data;
            return this;
        }

        if (!data) {
            this._data.since = null;
            return this;
        }

        this._data.since = data.getTime();
        return this;
    }

    status(data: USR_PresenceStatus) {
        this._data.status = data;
        return this;
    }

    activity(cb: (activity: PresenceActivity) => PresenceActivity): this {
        if (!this._data.activities) this._data.activities = [];

        const activity = new PresenceActivity();

        this._data.activities.push(cb(activity).getJSON());
        return this;
    }

    getJSON() {
        const keys = ["afk", "status"] satisfies (keyof USR_PresenceUpdateData)[];
        if (!IncludesKeys(this._data, keys)) throw new AxiniteTypeError(`Missing required properties for ${this.constructor.name}.`, {
            "need": keys
        });

        if (!this._data.activities) this._data.activities = [];

        return this._data as USR_PresenceUpdateData;
    }
}
