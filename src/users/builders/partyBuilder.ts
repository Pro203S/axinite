import type { USR_Activity } from "../types.js";

export class PresenceParty {
    private _data: Partial<NonNullable<USR_Activity["party"]>> = {};

    constructor() { };

    id(data: string) {
        this._data.id = data;
        return this;
    }

    currentSize(size: number) {
        if (!this._data.size) this._data.size = [0, 0];
        this._data.size[0] = size;
        return this;
    }

    maxSize(size: number) {
        if (!this._data.size) this._data.size = [0, 0];
        this._data.size[1] = size;
        return this;
    }

    getJSON() {
        return this._data as NonNullable<USR_Activity["party"]>;
    }
}
