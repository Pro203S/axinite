import * as http from "node:http";
import * as https from "node:https";
import { IncludesKeys } from "../lib/typeCheck.js";
import type { GAT_Interaction, GAT_PongInteractionResponse } from "../gateway/types.js";
import { globals } from "../lib/global.js";
import AxiniteError from "../errors/AxiniteError.js";
import AxiniteTypeError from "../errors/AxiniteTypeError.js";
import { createEd25519Verifier } from "../lib/ed25519.js";

// PING, PONG, 헤더 인증

type Config = {
    "port"?: number,
    "hostname"?: string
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

    constructor(private config: Config) {
        this.config.port ??= PORT;
        this.config.hostname ??= "0.0.0.0";

        if (this.config.secure) {
            this._https = https.createServer(this.config.serverOptions ?? {}, this.handler);
        } else {
            this._http = http.createServer(this.config.serverOptions ?? {}, this.handler);
        }
    };

    close() {
        if (this.config.secure) {
            this._https.close();
            this._https.closeAllConnections();
            return;
        }

        this._http.close();
        this._http.closeAllConnections();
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

    private readonly handler: http.RequestListener = async (req, res) => {
        if (!globals.config.publicKey) throw new AxiniteTypeError("publicKey is required to use Listener.");

        if (req.method?.toUpperCase?.() !== "POST") {
            res.writeHead(405, { "Allow": "POST" });
            res.end();
        }

        const chunks: Buffer[] = [];

        for await (const chunk of req) {
            chunks.push(chunk);
        }

        const rawBody = Buffer.concat(chunks).toString("utf-8");
        const body = JSON.parse(rawBody.slice(0, rawBody.lastIndexOf("}") + 1));

        const keys = ["id", "token", "type"] satisfies (keyof GAT_Interaction)[];
        if (!IncludesKeys(body, keys)) {
            res.writeHead(400);
            res.end();
            console.warn(`[Listener] [${timeformat()}] Received an invalid form body from ${req.socket.remoteAddress ?? "<unknown>"}.`);
            return;
        }

        if (!globals.currentRest) {
            throw new AxiniteError("REST configuration not found. Did you create an instance of Axinite first?");
        }

        const ed25519 = req.headers["x-signature-ed25519"];
        const timestamp = req.headers["x-signature-timestamp"];

        if (!ed25519 || !timestamp) {
            res.writeHead(401);
            res.end();
            console.warn(`[Listener] [${timeformat()}] Received an interaction without a signature from ${req.socket.remoteAddress ?? "<unknown>"}.`);
            return;
        }

        const verify = createEd25519Verifier(globals.config.publicKey);
        const valid = typeof timestamp === "string" && verify(Buffer.concat([Buffer.from(timestamp), ...chunks]), ed25519);

        if (!valid) {
            res.writeHead(401);
            res.end();
            console.warn(`[Listener] [${timeformat()}] Received an invalid signature from ${req.socket.remoteAddress ?? "<unknown>"}.`);
            return;
        }

        if (body.type === 1) return await globals.currentRest.post(`/interactions/${body.id}/${body.token}/callback`, {
            "body": {
                "type": 1
            } satisfies GAT_PongInteractionResponse
        });

        console.log(body);
    };
}
