import AxiniteError from "./AxiniteError.js";

const errorMap: Record<number, string> = {
    0: "Unknown Error",
    4000: "Unknown Error",
    4001: "Unknown opcode",
    4002: "Decode Error",
    4003: "Not authenticated",
    4004: "Authentication failed",
    4005: "Already authenticated",
    4007: "Invalid seq",
    4008: "Rate limited",
    4009: "Session timed out",
    4010: "Invalid shard",
    4011: "Sharding required",
    4012: "Invalid API version",
    4013: "Invalid intent(s)",
    4014: "Disallowed intent(s)",
};

export default class AxiniteGatewayError extends AxiniteError {
    public readonly code?: number;

    constructor(codeOrMessage: number | string, { detail, cause }: { detail?: string; cause?: unknown } = {}) {
        const code = typeof codeOrMessage === "number" ? codeOrMessage : undefined;
        const message = typeof codeOrMessage === "string" ? codeOrMessage : "Discord Gateway error. See https://docs.discord.com/developers/topics/opcodes-and-status-codes#gateway-close-event-codes for details.";
        const description = code === undefined ? "" : `${code} ${errorMap[code] ?? errorMap[0]}`;
        super(message, description, detail ?? "");
        this.code = code;
        if (cause !== undefined) this.cause = cause;
    }
}
