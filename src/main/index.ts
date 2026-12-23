import { GAT_MessageComponentTypeMap, type GAT_ControlEvents, type GAT_DispatchEvents, type GAT_MessageComponentInteraction, type GAT_MessageInteractableComponents, type GAT_MessageInteractionResponse, type GAT_ReadyData } from "../api/gateway.js";
import REST from "../api/REST.js";
import Interaction, { AutocompleteCallback } from "../commands/callback.js";
import MapCommands, { getCommandKey } from "../commands/mapper.js";
import type { CMD_AutocompleteHandler, CMD_CommandCreators, CMD_ComponentHandler, CMD_CreateGlobalApplicationCommandBody, CMD_HandlerCallback } from "../commands/types.js";
import Gateway from "../gateway/index.js";
import { GatewayIntentBits } from "../gateway/intent.js";
import BitWise from "../lib/bitwise.js";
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

type RegisteredCommand = { info: CMD_CommandCreators; handler: CMD_HandlerCallback<any> };

let commandSync = Promise.resolve();

export default class Axinite {
    private readonly _identifyBuckets = new Map<number, Promise<number>>();
    private _gateway?: Gateway;
    private _login?: { started: Promise<void>; ready: Promise<GAT_ReadyData> };
    private readonly _commandHandlers = new Map<string | undefined, Map<string, RegisteredCommand>>();
    private readonly _componentHandlers = new Map<string, CMD_ComponentHandler<any>>();
    private readonly _autocompleteHandlers = new Map<string, CMD_AutocompleteHandler>();
    private _dispatchEventEmitter = new EventEmitter<GAT_DispatchEvents>();
    private _eventEmitter = new EventEmitter<GAT_ControlEvents>();

    private _rest!: REST;

    constructor(private config: AxiniteConfig) {
        this._rest = new REST(config.token, config.appId, config.tokenType, config.apiVersion);

        this._dispatchEventEmitter.addListener("INTERACTION_CREATE", async interaction => {
            const interactionREST = new Interaction(this._rest, interaction.id, interaction.token);

            // APPLICATION_COMMAND
            if (interaction.type === 2) {
                const { name, type, guild_id: guildId } = interaction.data;
                const command = this._commandHandlers.get(guildId)?.get(getCommandKey(name, type));
                if (!command) return;

                return command.handler({ interaction, callback: interactionREST });
            }

            // handle message component
            if (interaction.type === 3) {
                const handler = this._componentHandlers.get(`${interaction.data.component_type}_${interaction.data.custom_id}`);
                if (!handler) return;

                return handler({ interaction, callback: interactionREST });
            }

            // handle autocomplete
            if (interaction.type === 4) {
                const handler = this._autocompleteHandlers.get(interaction.data.name);
                if (!handler) return;

                return handler({ interaction, callback: new AutocompleteCallback(this._rest, interaction.id, interaction.token) });
            }

            // handle modal submit
            if (interaction.type === 5) {
            }
        });
    }

    registerCommand<T extends CMD_CommandCreators>(info: T, handler: CMD_HandlerCallback<T>): Axinite {
        const guildId = "guildId" in info ? info.guildId : undefined;
        if (guildId !== undefined && (typeof guildId !== "string" || !/^\d+$/.test(guildId))) {
            throw new TypeError("Guild commands require a Discord guild ID.");
        }

        const cmd = info.getJSON();
        const commandHandlers = this._commandHandlers.get(guildId) ?? new Map<string, RegisteredCommand>();
        commandHandlers.set(getCommandKey(cmd.name, cmd.type), { info, handler });
        this._commandHandlers.set(guildId, commandHandlers);

        return this;
    }

    registerAutocomplete(cmdName: string, handler: CMD_AutocompleteHandler): Axinite {
        this._autocompleteHandlers.set(cmdName, handler);

        return this;
    }

    registerComponent<T extends keyof GAT_MessageInteractableComponents = keyof GAT_MessageInteractableComponents>(type: T, customId: string, handler: CMD_ComponentHandler<T>) {
        this._componentHandlers.set(`${GAT_MessageComponentTypeMap[type]}_${customId}`, handler);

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
        // Command syncs share the same cache file.
        const sync = commandSync.then(() => this.syncCommands());
        commandSync = sync.catch(() => { });
        await sync;

        // 실제 로그인
        if (!this._login) {
            const { apiVersion, intents = 0, shardCount } = this.config;
            const intentBits = typeof intents === "number" ? intents : BitWise.combine(intents.map(intent => GatewayIntentBits[intent]));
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

    private async syncCommands(): Promise<void> {
        const { appId } = this.config;
        const cachedGuildIds = await data.getCommandGuildIds(appId);
        const scopes = new Set([undefined, ...this._commandHandlers.keys(), ...cachedGuildIds]);

        for (const guildId of scopes) {
            const cacheKey = guildId === undefined ? `${appId}_commands` as const : `${appId}_commands_${guildId}` as const;
            const cache = await data.get(cacheKey);
            const guildCache: Record<string, string> = cache && typeof cache === "object" ? cache : {};
            const previousCommandMap = guildId === undefined ? cache : guildCache[appId] ?? (await data.get(`command_${guildId}`))?.[appId];

            const registered = this._commandHandlers.get(guildId)?.values() ?? [];
            const commands = Array.from(registered, ({ info }) => {
                const command: CMD_CreateGlobalApplicationCommandBody = info.getJSON();
                if (guildId === undefined) return command;

                const { contexts, integration_types, dm_permission, ...guildCommand } = command;
                return guildCommand;
            });

            if (previousCommandMap === undefined && commands.length === 0) continue;
            const commandMap = MapCommands(commands);
            if (previousCommandMap === commandMap) continue;

            const scopePath = guildId === undefined ? "" : `/guilds/${guildId}`;
            const path = `/applications/${appId}${scopePath}/commands`;
            const response = await this._rest.put<unknown>(path, { body: commands });
            if (!Array.isArray(response)) throw new Error(`Discord did not return a command list for ${path}.`);

            if (guildId === undefined) {
                await data.set(cacheKey, commandMap);
            } else {
                await data.set(cacheKey, { ...guildCache, [appId]: commandMap });
            }
        }
    }
}
