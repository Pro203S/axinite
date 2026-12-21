import type { GAT_CommandInteraction, GAT_Interaction, GAT_ReadyData } from "../api/gateway.js";
import REST from "../api/REST.js";
import type ChatInputCommand from "../commands/chatInput.js";
import type { CMD_HandlerReturns } from "../commands/types.js";
import Gateway from "../gateway/index.js";
import { GatewayIntentBits, GatewayIntentsValue } from "../gateway/intent.js";
import type { USR_PresenceUpdateData } from "../users/types.js";

export type { GAT_ReadyData, USR_PresenceUpdateData };

export type AxiniteConfig = {
    "token": string;
    "tokenType"?: string;
    "apiVersion"?: number;
    "appId": string;
    "intents"?: (keyof typeof GatewayIntentBits)[] | number;
    "shardCount"?: number | "auto";
};

export default class Axinite {
    private readonly _identifyBuckets = new Map<number, Promise<number>>();
    private _gateway?: Gateway;
    private _login?: { started: Promise<void>; ready: Promise<GAT_ReadyData> };
    private _commandHandlers: Record<string, ((interaction: GAT_CommandInteraction) => any)[]> = {};

    constructor(private config: AxiniteConfig) { }

    registerCommand(info: ChatInputCommand, handler: (interaction: GAT_CommandInteraction) => CMD_HandlerReturns): Axinite {
        const cmd = info.getJSON();

        if (!this._commandHandlers[cmd.name])
            this._commandHandlers[cmd.name] = [];

        //@ts-ignore 오류가나겠어~
        this._commandHandlers[cmd.name].push(handler);
        return this;
    }

    registerEvent(): Axinite {
        return this;
    }

    registerGatewayEvent(): Axinite {
        return this;
    }

    setPresence(data: USR_PresenceUpdateData): void {
        if (!this._gateway) throw new Error("Gateway is not connected.");
        
        this._gateway.send({
            "op": 3,
            "d": data
        });
    }

    async login(handler?: (context: GAT_ReadyData) => void | Promise<void>): Promise<void> {
        // TODO: 커맨드 등록

        
        // gateway 연결
        if (!this._login) {
            const { token, tokenType, apiVersion, intents = 0, shardCount } = this.config;
            const rest = new REST(token, tokenType, apiVersion);
            const intentBits = typeof intents === "number" ? intents : GatewayIntentsValue(intents.map(intent => GatewayIntentBits[intent]));
            const gateway = new Gateway(rest, intentBits, this._identifyBuckets, shardCount, apiVersion);
            this._gateway = gateway;

            const firstReady = gateway.waitFor("READY");
            const started = gateway.connect();
            const ready = Promise.all([started, firstReady]).then(([, data]) => {
                // TODO: 이벤트 등록 구현
                return data;
            });
            this._login = { started, ready };

            void started.catch(() => {
                gateway.disconnect();
                if (this._gateway === gateway) {
                    this._gateway = undefined;
                    this._login = undefined;
                }
            });
            // Login calls without a handler only await the Gateway startup.
            void ready.catch(() => {});
        }

        const login = this._login;
        if (!handler) return login.started;

        const context = await login.ready;
        if (this._login !== login) throw new DOMException("Discord login was cancelled.", "AbortError");
        await handler(context);
    }

    async logout(): Promise<void> {
        this._gateway?.disconnect();
        this._gateway = undefined;
        this._login = undefined;
    }
}
