import { GAT_MessageComponentTypeMap, type GAT_ControlEvents, type GAT_MessageInteractableComponents, type GAT_ReadyData } from "../gateway/types.js";
import REST, { getRest, runWithRest, setRest } from "../api/REST.js";
import Callback, { AutocompleteCallback } from "../commands/callback.js";
import MapCommands, { getCommandKey } from "../commands/mapper.js";
import type { CMD_ApplicationCommand, CMD_AutocompleteHandler, CMD_CommandCreators, CMD_ComponentHandler, CMD_CreateGlobalApplicationCommandBody, CMD_HandlerCallback, CMD_ModalHandler } from "../commands/types.js";
import AxiniteGatewayError from "../errors/AxiniteGatewayError.js";
import AxiniteRESTError from "../errors/AxiniteRESTError.js";
import AxiniteTypeError from "../errors/AxiniteTypeError.js";
import Gateway, { setGateway } from "../gateway/index.js";
import { GatewayIntentBits } from "../gateway/intent.js";
import BitWise from "../lib/bitwise.js";
import data from "../lib/data.js";
import { getDispatchCache } from "../lib/dispatchCache.js";
import EventEmitter from "../lib/eventEmitter.js";
import { globals } from "../lib/global.js";
import type { DispatchEvents } from "./types.js";
import createDispatchHandler from "./defaultEvents.js";
import Listener, { type ListenerConfig } from "../api/listener.js";

export type AxiniteConfig = {
    "token": string;
    "tokenType"?: string;
    "publicKey"?: string;
    "apiVersion"?: number;
    "appId": string;
    "intents"?: (keyof typeof GatewayIntentBits)[] | number;
    "shardCount"?: number | "auto";
    "ignoreInteractionError"?: boolean;
    "cacheTtl"?: number;
    "cacheMax"?: number;
};

export type RegisteredCommand = { info: CMD_CommandCreators; handler: CMD_HandlerCallback<any> };

export default class Axinite {
    private readonly _identifyBuckets = new Map<number, Promise<number>>();
    private _login?: { gateway: Gateway; started: Promise<void>; ready: Promise<GAT_ReadyData> };
    private _loginController = new AbortController();
    private readonly _commandHandlers = new Map<string | undefined, Map<string, RegisteredCommand>>();
    private readonly _modalHandlers = new Map<string, CMD_ModalHandler>();
    private readonly _componentHandlers = new Map<string, CMD_ComponentHandler<any>>();
    private readonly _autocompleteHandlers = new Map<string | undefined, Map<string, CMD_AutocompleteHandler>>();
    private readonly _dispatchEventEmitter: EventEmitter<DispatchEvents>;
    private readonly _dispatchGatewayEvent: ReturnType<typeof createDispatchHandler>;
    private _eventEmitter = new EventEmitter<GAT_ControlEvents>();
    private _listener?: Listener;

    private readonly config: AxiniteConfig;
    private readonly _rest: REST;

    constructor(config: AxiniteConfig) {
        const defaults = globals.config;
        const {
            appId,
            token,
            tokenType = defaults.tokenType,
            apiVersion = defaults.apiVersion,
            intents = defaults.intents,
            shardCount = defaults.shardCount,
            cacheMax = defaults.cacheMax,
            cacheTtl = defaults.cacheTtl,
            ignoreInteractionError = defaults.ignoreInteractionError ?? false,
            publicKey = defaults.publicKey
        } = config;
        this.config = { appId, token, tokenType, apiVersion, intents, shardCount, cacheTtl, cacheMax, ignoreInteractionError, publicKey };
        this._rest = new REST(token, appId, tokenType, apiVersion);
        globals.config = { tokenType, apiVersion, intents: Array.isArray(intents) ? [...intents] : intents, shardCount, cacheMax, cacheTtl, ignoreInteractionError, publicKey };
        setRest(this._rest);

        this._dispatchEventEmitter = new EventEmitter<DispatchEvents>(ignoreInteractionError ? { INTERACTION_CREATE: () => { } } : undefined);
        this._dispatchGatewayEvent = createDispatchHandler(this._dispatchEventEmitter, getDispatchCache(this._rest));
        this._dispatchEventEmitter.addListener("INTERACTION_CREATE", interaction => runWithRest(this._rest, async () => {
            const canUpdateComponentMessage = interaction.type === 3 || (interaction.type === 5 && interaction.message !== undefined);
            const interactionREST = new Callback(interaction.id, interaction.token, canUpdateComponentMessage);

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
                const { name, guild_id: guildId } = interaction.data;
                const handler = this._autocompleteHandlers.get(guildId)?.get(name);
                if (!handler) return;

                return handler({ interaction, callback: new AutocompleteCallback(interaction.id, interaction.token) });
            }

            // handle modal submit
            if (interaction.type === 5) {
                const handler = this._modalHandlers.get(interaction.data.custom_id);
                if (!handler) return;

                return handler({ interaction, callback: interactionREST });
            }
        }));
    }

    registerCommand<T extends CMD_CommandCreators>(info: T, handler: CMD_HandlerCallback<T>): Axinite {
        const guildId = "guildId" in info ? info.guildId : undefined;
        if (guildId !== undefined && (typeof guildId !== "string" || !/^\d+$/.test(guildId))) {
            throw new AxiniteTypeError("Guild commands require a Discord guild ID.");
        }

        const cmd = info.getJSON();
        const commandHandlers = this._commandHandlers.get(guildId) ?? new Map<string, RegisteredCommand>();
        commandHandlers.set(getCommandKey(cmd.name, cmd.type), { info, handler });
        this._commandHandlers.set(guildId, commandHandlers);
        if (this._listener) {
            this._listener.setHandlers({ "commandHandlers": this._commandHandlers });
        }

        return this;
    }

    registerAutocomplete(cmdName: string, handler: CMD_AutocompleteHandler, guildId?: string): Axinite {
        if (guildId !== undefined && (typeof guildId !== "string" || !/^\d+$/.test(guildId))) {
            throw new AxiniteTypeError("Guild commands require a Discord guild ID.");
        }

        const handlers = this._autocompleteHandlers.get(guildId) ?? new Map<string, CMD_AutocompleteHandler>();
        handlers.set(cmdName, handler);
        this._autocompleteHandlers.set(guildId, handlers);
        if (this._listener) {
            this._listener.setHandlers({ "autocompleteHandlers": this._autocompleteHandlers });
        }

        return this;
    }

    registerComponent<T extends keyof GAT_MessageInteractableComponents = keyof GAT_MessageInteractableComponents>(type: T, customId: string, handler: CMD_ComponentHandler<T>) {
        this._componentHandlers.set(`${GAT_MessageComponentTypeMap[type]}_${customId}`, handler);
        if (this._listener) {
            this._listener.setHandlers({ "componentHandlers": this._componentHandlers });
        }

        return this;
    }

    registerModal(customId: string, handler: CMD_ModalHandler): Axinite {
        this._modalHandlers.set(customId, handler);
        if (this._listener) {
            this._listener.setHandlers({ "modalHandlers": this._modalHandlers });
        }

        return this;
    }

    registerEvent<K extends keyof DispatchEvents>(eventName: K, handler: (...args: DispatchEvents[K]) => void): Axinite {
        this._dispatchEventEmitter.addListener(eventName, (...args) => runWithRest(this._rest, () => handler(...args)));

        return this;
    }

    registerGatewayEvent<K extends keyof GAT_ControlEvents>(eventName: K, handler: (...args: GAT_ControlEvents[K]) => void): Axinite {
        this._eventEmitter.addListener(eventName, (...args) => runWithRest(this._rest, () => handler(...args)));

        return this;
    }

    listenForHTTPInteractions(options?: {
        "onOpen"?: () => void,
    } & ListenerConfig) {
        this._listener = new Listener(options ?? {}, this._commandHandlers, this._modalHandlers, this._componentHandlers, this._autocompleteHandlers);
        this._listener.listen().then(options?.onOpen);

        return this;
    }

    async login(handler?: (context: GAT_ReadyData) => void | Promise<void>): Promise<void> {
        return runWithRest(this._rest, () => this.startLogin(handler));
    }

    async logout(): Promise<void> {
        const reason = new AxiniteGatewayError("Discord login was cancelled.");
        this._loginController.abort(reason);
        this._loginController = new AbortController();
        this._login?.gateway.disconnect(reason);
    }

    private async startLogin(handler?: (context: GAT_ReadyData) => void | Promise<void>): Promise<void> {
        const signal = this._loginController.signal;
        // Command syncs share the same cache file.
        const sync = globals.commandSync.then(() => {
            signal.throwIfAborted();
            return this.syncCommands();
        });
        globals.commandSync = sync.catch(() => { });

        const cancelled = Promise.withResolvers<never>();
        const onAbort = () => cancelled.reject(signal.reason);
        signal.addEventListener("abort", onAbort, { once: true });
        try {
            await Promise.race([sync, cancelled.promise]);
        } finally {
            signal.removeEventListener("abort", onAbort);
        }
        signal.throwIfAborted();

        // 실제 로그인
        if (!this._login) {
            const { apiVersion, intents = 0, shardCount } = this.config;
            const intentBits = typeof intents === "number" ? intents : BitWise.combine(intents.map(intent => GatewayIntentBits[intent]));
            const gateway = new Gateway(intentBits, this._identifyBuckets, shardCount, apiVersion);
            setGateway(gateway);

            const firstReady = gateway.waitFor("READY");
            const started = gateway.connect(this._dispatchGatewayEvent, this._eventEmitter);
            const ready = Promise.all([started, firstReady]).then(([, data]) => data);
            this._login = { gateway, started, ready };

            gateway.signal.addEventListener("abort", () => {
                if (this._login?.gateway === gateway) this._login = undefined;
            }, { once: true });
            void started.catch(error => gateway.disconnect(error));
            // Login calls without a handler only await the Gateway startup.
            void ready.catch(() => { });
        }

        const { gateway, started, ready } = this._login;
        if (!handler) return started;

        const context = await ready;
        gateway.signal.throwIfAborted();
        await handler(context);
    }

    private async syncCommands(): Promise<void> {
        const rest = getRest();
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
            if (guildId === undefined) {
                const existing = await rest.get<Pick<CMD_ApplicationCommand, "id" | "name" | "type">[]>(path, { doNotCache: true });
                if (!Array.isArray(existing)) throw new AxiniteRESTError({ message: `Discord did not return a command list for ${path}.` });

                const entryPoint = existing.find(command => command.type === 4 && !commands.some(next => next.type === 4 && next.name === command.name));
                if (entryPoint) {
                    // Force another sync if the deletion succeeds but the overwrite fails.
                    await data.set(cacheKey, "");
                    const deleted = await rest.delete<unknown>(`${path}/${entryPoint.id}`);
                    if (deleted !== undefined) throw new AxiniteRESTError({ message: `Discord did not confirm deletion of Entry Point command ${entryPoint.id}.` });
                }
            }

            const response = await rest.put<unknown>(path, { body: commands });
            if (!Array.isArray(response)) throw new AxiniteRESTError({ message: `Discord did not return a command list for ${path}.` });

            if (guildId === undefined) {
                await data.set(cacheKey, commandMap);
            } else {
                await data.set(cacheKey, { ...guildCache, [appId]: commandMap });
            }
        }
    }
}
