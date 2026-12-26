export function IncludesKeys<T extends object>(data: T, keys: (keyof T)[]): this is T {
    return typeof data === "object" && data !== null && keys.every(key => Object.hasOwn(data, key) && data[key] !== undefined);
}
