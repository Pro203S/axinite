import AxiniteTypeError from "../../errors/AxiniteTypeError.js";
import { IncludesKeys } from "../../lib/typeCheck.js";
import { PresenceEmoji } from "./emojiBuilder.js";
import { PresenceParty } from "./partyBuilder.js";
import { USR_ActivityStatusDisplayType, USR_ActivityType, type USR_PresenceUpdateActivity } from "../types.js";

export default class PresenceActivity {
    private _data: Partial<USR_PresenceUpdateActivity> = {};

    constructor() { };

    name(data: string) {
        this._data.name = data;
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

    createdAt(date: Date): this;
    /** in milliseconds */
    createdAt(unix: number): this;
    createdAt(date: Date | number) {
        if (typeof date === "number") {
            this._data.created_at = date;
            return this;
        }

        this._data.created_at = date.getTime();
        return this;
    }

    timestampsStart(date: Date): this;
    /** in milliseconds */
    timestampsStart(unix: number): this;
    timestampsStart(date: Date | number) {
        if (!this._data.timestamps) this._data.timestamps = {};

        if (typeof date === "number") {
            this._data.timestamps.start = date;
            return this;
        }

        this._data.timestamps.start = date.getTime();
        return this;
    }

    timestampsEnd(date: Date): this;
    /** in milliseconds */
    timestampsEnd(unix: number): this;
    timestampsEnd(date: Date | number) {
        if (!this._data.timestamps) this._data.timestamps = {};

        if (typeof date === "number") {
            this._data.timestamps.end = date;
            return this;
        }

        this._data.timestamps.end = date.getTime();
        return this;
    }

    applicationId(id: string) {
        this._data.application_id = id;
        return this;
    }

    statusDisplayType(data: keyof typeof USR_ActivityStatusDisplayType) {
        this._data.status_display_type = USR_ActivityStatusDisplayType[data];
        return this;
    }

    details(data: string) {
        this._data.details = data;
        return this;
    }

    detailsUrl(url: URL): this;
    detailsUrl(url: string): this;
    detailsUrl(url: URL | string) {
        if (typeof url === "string") {
            this._data.details_url = url;
            return this;
        }

        this._data.details_url = url.href;
        return this;
    }

    state(data: string) {
        this._data.details = data;
        return this;
    }

    stateUrl(url: URL): this;
    stateUrl(url: string): this;
    stateUrl(url: URL | string) {
        if (typeof url === "string") {
            this._data.details_url = url;
            return this;
        }

        this._data.details_url = url.href;
        return this;
    }

    emoji(emoji: (emoji: PresenceEmoji) => PresenceEmoji) {
        const e = new PresenceEmoji();
        this._data.emoji = emoji(e).getJSON();

        return this;
    }

    party(party: (party: PresenceParty) => PresenceParty) {
        const e = new PresenceParty();
        this._data.party = party(e).getJSON();

        return this;
    }

    // TODO: asset builder, secrets builder 만들기

    getJSON() {
        const keys = ["name", "type"] satisfies (keyof typeof this._data)[];
        if (!IncludesKeys(this._data, keys) || !this._data.name || this._data.type == null) throw new AxiniteTypeError("Missing required properties for PresenceActivity.", {
            "need": keys
        });

        return this._data as USR_PresenceUpdateActivity;
    }
};
