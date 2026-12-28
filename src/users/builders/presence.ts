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
    since(data: Date | number) {
        if (typeof data === "number") {
            this._data.since = data;
            return this;
        }

        this._data.since = data.getTime();
        return this;
    }

    status(data: USR_PresenceStatus) {
        this._data.status = data;
        return this;
    }

    activity(data: USR_PresenceUpdateActivity): this
    activity(cb: (activity: PresenceActivity) => PresenceActivity): this
    activity(data: USR_PresenceUpdateActivity | ((activity: PresenceActivity) => PresenceActivity)) {
        if (!this._data.activities) this._data.activities = [];

        if (typeof data === "function") {
            const activity = new PresenceActivity();
            
            this._data.activities.push(data(activity).getJSON());
            return this;
        }

        this._data.activities.push(data);

        return this;
    }

    getJSON() {
        const keys = ["activities", "afk", "status"] satisfies (keyof USR_PresenceUpdateData)[];
        if (!IncludesKeys(this._data, keys)) throw new AxiniteTypeError("Missing required properties for Presence.", {
            "need": keys
        });

        return this._data as USR_PresenceUpdateData;
    }
}
