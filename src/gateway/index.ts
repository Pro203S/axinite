import type ws from "./socket";

export default class Gateway {
    private _ws!: ws;

    constructor(private token: string) { }

    connect() {

    }
}