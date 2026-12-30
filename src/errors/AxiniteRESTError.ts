import AxiniteError from "./AxiniteError.js";

export default class AxiniteRESTError extends AxiniteError {
    public readonly code?: number;

    constructor(public readonly response: unknown, public readonly status?: number, cause?: unknown, public readonly path?: string) {
        const code = response && typeof response === "object" && "code" in response && typeof response.code === "number" ? response.code : undefined;
        const message = response && typeof response === "object" && "message" in response && typeof response.message === "string" ? response.message : undefined;
        const details = message !== undefined && code !== undefined && code !== 0 ? `${code} ${message}` : message;
        const statusText = status === undefined ? "" : ` (HTTP ${status})`;
        const pathText = path === undefined ? "" : ` at ${path}`;
        super(`Discord REST API error${statusText}${pathText}. See https://docs.discord.com/developers/reference#error-messages for details.`, details ?? "");
        this.code = code;
        if (cause !== undefined) this.cause = cause;
    }
}
