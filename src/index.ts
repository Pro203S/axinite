import REST from "./api/REST";
import Gateway from "./gateway";
import { GatewayIntentBits, GatewayIntentsValue } from "./gateway/intent";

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
    private _login?: Promise<void>;

    constructor(private config: AxiniteConfig) { }

    registerCommand(): Axinite {
        return this;
    }

    registerEvent(): Axinite {
        return this;
    }

    registerGatewayEvent(): Axinite {
        return this;
    }

    async login(): Promise<void> {
        if (this._login) return this._login;

        const { token, tokenType, apiVersion, intents = 0, shardCount } = this.config;
        const rest = new REST(token, tokenType, apiVersion);
        const intentBits = typeof intents === "number" ? intents : GatewayIntentsValue(intents.map(intent => GatewayIntentBits[intent]));
        const gateway = new Gateway(rest, intentBits, this._identifyBuckets, shardCount, apiVersion);
        this._gateway = gateway;
        this._login = gateway.connect().catch(error => {
            gateway.disconnect();
            if (this._gateway === gateway) {
                this._gateway = undefined;
                this._login = undefined;
            }
            throw error;
        });
        return this._login;
    }

    async logout(): Promise<void> {
        this._gateway?.disconnect();
        this._gateway = undefined;
        this._login = undefined;

    }
}
