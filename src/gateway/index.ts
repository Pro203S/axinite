import REST from "@/api/REST";
import ws from "./socket";
import type { GET_GatewayBot, GT_ReceiveEvents } from "@/api/gateway";

export default class Gateway {
    private _ws!: ws;
    private _heartbeatInterval?: NodeJS.Timeout;
    private _seq: number | null = null;

    constructor(private _rest: REST, private _intent: number) { }

    async connect() {
        const r = await this._rest.get<GET_GatewayBot>("/gateway/bot");
        this._ws = new ws(r.url, { "Authorization": this._rest.authorization });
        this._ws.on("open", () => console.log("Gateway open"));
        this._ws.on("payload", (d) => {
            const data = JSON.parse(d) as GT_ReceiveEvents;
            if (data.op === 10) {
                this._heartbeatInterval = setInterval(() => {
                    this._ws.send({
                        "op": 1,
                        "d": this._seq
                    });
                }, data.d.heartbeat_interval);

                this._ws.send({
                    "op": 2,
                    "d": {
                        "token": this._rest.token,
                        "shards": []
                    }
                });

                return;
            }

            
        });
        this._ws.on("close", console.log);

        this._ws.connect();

        
    }

    async disconnect() {
        clearInterval(this._heartbeatInterval);
        this._ws.disconnect();
    }

}