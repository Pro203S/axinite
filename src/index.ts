import REST from "./api/REST";
import Gateway from "./gateway";
import { GatewayIntentBits, GatewayIntentsValue } from "./gateway/intent";

export type AxiniteConfig = {
    "token": string;
    "tokenType"?: string;
    "apiVersion"?: number;
    "appId": string;
    "intents"?: (keyof typeof GatewayIntentBits)[] | number;
};

export default class Axinite {
    private _rest!: REST;
    private _gateway!: Gateway;
    
    constructor(
        private config: AxiniteConfig
    ) { }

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
        this._rest = new REST(this.config.token, this.config.tokenType, this.config.apiVersion);
        this._gateway = new Gateway(this._rest,
            this.config.intents ?
            (typeof this.config.intents === "number" ? this.config.intents : GatewayIntentsValue(this.config.intents.map(v => GatewayIntentBits[v]))) : 0);
        await this._gateway.connect();
    }

    async logout(): Promise<void> {

    }
}
