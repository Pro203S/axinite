import type { GAT_ControlEvents, GAT_DispatchEvents, GAT_ReadyData } from "../api/gateway.js";
import REST from "../api/REST.js";
import Interaction from "../commands/callback.js";
import MapCommands, { getCommandKey } from "../commands/mapper.js";
import type { CMD_CommandCreators, CMD_HandlerCallback } from "../commands/types.js";
import Gateway from "../gateway/index.js";
import { GatewayIntentBits, GatewayIntentsValue } from "../gateway/intent.js";
import data from "../lib/data.js";
import EventEmitter from "../lib/eventEmitter.js";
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
    private readonly _commandHandlers = new Map<string, { info: CMD_CommandCreators; handler: CMD_HandlerCallback<any> }>();
    private _dispatchEventEmitter = new EventEmitter<GAT_DispatchEvents>();
    private _eventEmitter = new EventEmitter<GAT_ControlEvents>();
    private _rest!: REST;

    constructor(private config: AxiniteConfig) {
        this._rest = new REST(config.token, config.appId, config.tokenType, config.apiVersion);
        this._dispatchEventEmitter.addListener("INTERACTION_CREATE", async interaction => {
            const interactionREST = new Interaction(this._rest, interaction.id, interaction.token);

            // APPLICATION_COMMAND
            if (interaction.type === 2) {
                const command = this._commandHandlers.get(getCommandKey(interaction.data.name, interaction.data.type));
                if (!command) return;

                return command.handler({ interaction, callback: interactionREST });
            }

            // handle message component
            if (interaction.type === 3) {
            }

            // handle autocomplete
            if (interaction.type === 4) {
            }

            // handle modal submit
            if (interaction.type === 5) {
            }
        });
    }

    registerCommand<T extends CMD_CommandCreators>(info: T, handler: CMD_HandlerCallback<T>): Axinite {
        const cmd = info.getJSON();

        this._commandHandlers.set(getCommandKey(cmd.name, cmd.type), { info, handler });
        return this;
    }

    registerEvent<K extends keyof GAT_DispatchEvents>(eventName: K, handler: (...args: GAT_DispatchEvents[K]) => void): Axinite {
        this._dispatchEventEmitter.addListener(eventName, handler);

        return this;
    }

    registerGatewayEvent<K extends keyof GAT_ControlEvents>(eventName: K, handler: (...args: GAT_ControlEvents[K]) => void): Axinite {
        this._eventEmitter.addListener(eventName, handler);

        return this;
    }

    setPresence(data: USR_PresenceUpdateData): void {
        if (!this._gateway) throw new Error("Gateway is not connected.");

        const { status, since = status === "idle" ? Date.now() : null, afk, activities } = data;
        this._gateway.send({
            "op": 3,
            "d": {
                since,
                activities: activities.map(({ name, type, url, state }) => ({ name, type, url, state })),
                status,
                afk
            }
        });
    }

    async login(handler?: (context: GAT_ReadyData) => void | Promise<void>): Promise<void> {
        const previousCommandMap = await data.get("commands");
        const commandInfos = [...this._commandHandlers.values()].map(({ info }) => info);
        const commandMap = MapCommands(commandInfos);
        if (previousCommandMap !== commandMap) {
            await this._rest.put(`/applications/${this.config.appId}/commands`, {
                "body": commandInfos.map(v => v.getJSON())
            });
            await data.set("commands", commandMap);
        }

        if (!this._login) {
            const { apiVersion, intents = 0, shardCount } = this.config;
            const intentBits = typeof intents === "number" ? intents : GatewayIntentsValue(intents.map(intent => GatewayIntentBits[intent]));
            const gateway = new Gateway(this._rest, intentBits, this._identifyBuckets, shardCount, apiVersion);
            this._gateway = gateway;

            const firstReady = gateway.waitFor("READY");
            const started = gateway.connect(this._dispatchEventEmitter, this._eventEmitter);
            const ready = Promise.all([started, firstReady]).then(([, data]) => data);
            this._login = { started, ready };

            void started.catch(() => {
                gateway.disconnect();
                if (this._gateway === gateway) {
                    this._gateway = undefined;
                    this._login = undefined;
                }
            });
            // Login calls without a handler only await the Gateway startup.
            void ready.catch(() => { });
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
