import * as http from "node:http";
import * as https from "node:https";
import { IncludesKeys } from "../lib/typeCheck.js";
import type { GAT_Interaction, GAT_PongInteractionResponse } from "../gateway/types.js";
import { globals } from "../lib/global.js";
import AxiniteError from "../errors/AxiniteError.js";
import AxiniteTypeError from "../errors/AxiniteTypeError.js";
import { createEd25519Verifier } from "../lib/ed25519.js";
import type { CMD_ModalHandler, CMD_ComponentHandler, CMD_AutocompleteHandler } from "../commands/types.js";
import type { RegisteredCommand } from "../main/index.js";
import { getCommandKey } from "../commands/mapper.js";
import Callback, { AutocompleteCallback } from "../commands/callback.js";

// PING, PONG, 헤더 인증

export type ListenerConfig = {
    "port"?: number,
    "hostname"?: string,
    "warn"?: boolean
} & (
        | { "secure": true; "serverOptions"?: https.ServerOptions }
        | { "secure"?: false; "serverOptions"?: http.ServerOptions }
    );

function timeformat() {
    const now = new Date();

    const month = now.getMonth() + 1;
    const date = now.getDate();

    const hours = now.getHours();
    const minutes = now.getMinutes();
    const seconds = now.getSeconds();
    const milliseconds = now.getMilliseconds();

    const pad = (a: number) => a < 10 ? `0${a}` : a;
    const pad100 = (a: number) => a < 100 ? a < 10 ? `00${a}` : `0${a}` : a;

    return `${now.getFullYear()}-${pad(month)}-${pad(date)} ${pad(hours)}:${pad(minutes)}:${pad(seconds)}.${pad100(milliseconds)}`;
}

const PORT = 3000;

export default class Listener {
    private _http!: http.Server;
    private _https!: https.Server;

    constructor(
        private config: ListenerConfig,
        private _commandHandlers: Map<string | undefined, Map<string, RegisteredCommand>>,
        private _modalHandlers: Map<string, CMD_ModalHandler>,
        private _componentHandlers: Map<string, CMD_ComponentHandler<any>>,
        private _autocompleteHandlers: Map<string | undefined, Map<string, CMD_AutocompleteHandler>>
    ) {
        this.config.port ??= PORT;
        this.config.hostname ??= "0.0.0.0";

        if (this.config.secure) {
            this._https = https.createServer(this.config.serverOptions ?? {}, this.handler);
        } else {
            this._http = http.createServer(this.config.serverOptions ?? {}, this.handler);
        }
    };

    async setHandlers({ commandHandlers, modalHandlers, componentHandlers, autocompleteHandlers }: {
        commandHandlers?: Map<string | undefined, Map<string, RegisteredCommand>>,
        modalHandlers?: Map<string, CMD_ModalHandler>,
        componentHandlers?: Map<string, CMD_ComponentHandler<any>>,
        autocompleteHandlers?: Map<string | undefined, Map<string, CMD_AutocompleteHandler>>
    }) {
        if (commandHandlers) this._commandHandlers = commandHandlers;
        if (modalHandlers) this._modalHandlers = modalHandlers;
        if (componentHandlers) this._componentHandlers = componentHandlers;
        if (autocompleteHandlers) this._autocompleteHandlers = autocompleteHandlers;
    }

    async listen() {
        return await new Promise<void>((resolve, reject) => {
            try {
                if (this.config.secure) {
                    this._https.listen(this.config.port, this.config.hostname, resolve);
                    return;
                }

                this._http.listen(this.config.port, this.config.hostname, resolve);
                return;
            } catch (err) {
                reject(err);
            }
        });
    }

    private safeParse<T>(data: string): T | false {
        try {
            return JSON.parse(data);
        } catch {
            return false;
        }
    }

    private readonly handler: http.RequestListener = async (req, res) => {
        if (!globals.config.publicKey) throw new AxiniteTypeError("publicKey is required to use Listener.");

        if (req.method?.toUpperCase?.() !== "POST") {
            res.writeHead(405, { "allow": "POST" });
            res.end();
            return;
        }

        const chunks: Buffer[] = [];

        for await (const chunk of req) {
            chunks.push(chunk);
        }

        const rawBody = Buffer.concat(chunks).toString("utf-8");
        const body = this.safeParse<GAT_Interaction>(rawBody.slice(0, rawBody.lastIndexOf("}") + 1));
        if (body === false) {
            res.writeHead(400);
            res.end();
            return;
        }

        const keys = ["id", "token", "type"] satisfies (keyof GAT_Interaction)[];
        if (!IncludesKeys(body, keys)) {
            res.writeHead(400);
            res.end();
            this.config.warn && console.warn(`[Listener] [${timeformat()}] Received an invalid form body from ${req.socket.remoteAddress ?? "<unknown>"}.`);
            return;
        }

        if (!globals.currentRest) {
            throw new AxiniteError("REST configuration not found. Did you create an instance of Axinite first?");
        }

        const ed25519 = req.headers["x-signature-ed25519"];
        const timestamp = req.headers["x-signature-timestamp"];

        if (!ed25519 || !timestamp || typeof timestamp !== "string") {
            res.writeHead(401);
            res.end();
            this.config.warn && console.warn(`[Listener] [${timeformat()}] Received an interaction without a signature from ${req.headers["x-forwarded-for"] ?? req.socket.remoteAddress ?? "<unknown>"}.`);
            return;
        }

        const verifier = createEd25519Verifier(globals.config.publicKey);
        if (!verifier(Buffer.concat([Buffer.from(timestamp), ...chunks]), ed25519)) {
            res.writeHead(401);
            res.end();
            this.config.warn && console.warn(`[Listener] [${timeformat()}] Received an invalid signature from ${req.headers["x-forwarded-for"] ?? req.socket.remoteAddress ?? "<unknown>"}.`);
            return;
        }

        res.writeHead(204);
        res.end();

        // ping
        if (body.type === 1) return await globals.currentRest.post(`/interactions/${body.id}/${body.token}/callback`, {
            "body": {
                "type": 1
            } satisfies GAT_PongInteractionResponse
        });

        const canUpdateComponentMessage = body.type === 3 || (body.type === 5 && body.message !== undefined);
        const interactionREST = new Callback(body.id, body.token, canUpdateComponentMessage);

        // application command
        if (body.type === 2) {
            const { name, type, guild_id: guildId } = body.data;
            const command = this._commandHandlers.get(guildId)?.get(getCommandKey(name, type));
            if (!command) return;

            return command.handler({ interaction: body, callback: interactionREST });
        }

        // handle message component
        if (body.type === 3) {
            const handler = this._componentHandlers.get(`${body.data.component_type}_${body.data.custom_id}`);
            if (!handler) return;

            return handler({ interaction: body, callback: interactionREST });
        }

        // handle autocomplete
        if (body.type === 4) {
            const { name, guild_id: guildId } = body.data;
            const handler = this._autocompleteHandlers.get(guildId)?.get(name);
            if (!handler) return;

            return handler({ interaction: body, callback: new AutocompleteCallback(body.id, body.token) });
        }

        // handle modal submit
        if (body.type === 5) {
            const handler = this._modalHandlers.get(body.data.custom_id);
            if (!handler) return;

            return handler({ interaction: body, callback: interactionREST });
        }
    };
}
