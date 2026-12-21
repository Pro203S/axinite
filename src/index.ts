import REST from "./api/REST";
import Gateway from "./gateway";

export type AxiniteConfig = {
    "token": string;
    "tokenType"?: string;
    "apiVersion"?: number;
    "appId": string;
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
        console.log(await this._rest.get("/gateway/bot"));
    }

    async logout(): Promise<void> {

    }
}
