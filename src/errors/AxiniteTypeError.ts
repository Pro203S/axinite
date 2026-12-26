import AxiniteError from "./AxiniteError.js";

type ErrorOptions = Partial<{
    "need": string[],
    "invalidType": string[],
    "cause": unknown
}>;

function getOptionsString(options: ErrorOptions): string {
    const a: string[] = [];
    const { need, invalidType } = options;

    if (need?.length) {
        a.push(`Missing required values: ${need.join(", ")}`);
    }

    if (invalidType?.length) {
        a.push(`Invalid value types: ${invalidType.join(", ")}`);
    }

    return a.join(" | ");
}

export default class AxiniteTypeError extends AxiniteError {
    constructor(message: string, options: ErrorOptions = {}) {
        super(message, getOptionsString(options));
        if (options.cause !== undefined) this.cause = options.cause;
    }
}
