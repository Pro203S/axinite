import AxiniteTypeError from "../errors/AxiniteTypeError.js";

function serialize(data: unknown): string {
    if (data === null) return "null";

    switch (typeof data) {
        case "string":
            return `string:${JSON.stringify(data)}`;

        case "number":
            return `number:${data}`;

        case "bigint":
            return `bigint:${data}`;

        case "boolean":
            return `boolean:${data}`;

        case "undefined":
            return "undefined";

        case "object": {
            if (Array.isArray(data)) {
                return `array:[${data.map(serialize).join(",")}]`;
            }

            const obj = data as Record<string, unknown>;

            return `object:{${Object.keys(obj)
                .sort()
                .map(key => `${JSON.stringify(key)}:${serialize(obj[key])}`)
                .join(",")}}`;
        }

        default:
            throw new AxiniteTypeError(`Unsupported type: ${typeof data}`);
    }
}

export function hash(data: unknown): string {
    const value = serialize(data);

    let h1 = 0xdeadbeef;
    let h2 = 0x41c6ce57;

    for (let i = 0; i < value.length; i++) {
        const code = value.charCodeAt(i);

        h1 = Math.imul(h1 ^ code, 2654435761);
        h2 = Math.imul(h2 ^ code, 1597334677);
    }

    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507)
        ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);

    h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507)
        ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);

    return (h2 >>> 0).toString(16).padStart(8, "0")
        + (h1 >>> 0).toString(16).padStart(8, "0");
}
