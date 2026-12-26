import AxiniteTypeError from "../errors/AxiniteTypeError.js";
import type { USR_PresenceUpdateActivity } from "./types.js";

export class PresenceActivity {
    private _data: Partial<USR_PresenceUpdateActivity> = {};

    constructor() { };

    getJSON() {
        const { name, type } = this._data;
        const need = [!name ? "name" : undefined, type == null ? "type" : undefined].filter(field => field !== undefined);
        if (need.length) throw new AxiniteTypeError("Presence activities require a name and type.", { need });
        
        return this._data as USR_PresenceUpdateActivity;
    }
};
