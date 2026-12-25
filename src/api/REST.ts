import { AsyncLocalStorage } from "node:async_hooks";
import { setTimeout as sleep } from "node:timers/promises";

const apiOrigin = "https://discord.com";
const maxRateLimitRetries = 3;

const restContext = new AsyncLocalStorage<REST>();
let currentRest: REST | undefined;

export function setRest(rest: REST): void {
    currentRest = rest;
}

export function getRest(): REST {
    const rest = getScopedRest() ?? currentRest;
    if (!rest) throw new Error("Axinite has not been initialized.");
    return rest;
}

export function getScopedRest(): REST | undefined {
    return restContext.getStore();
}

export function runWithRest<T>(rest: REST, callback: () => T): T {
    return restContext.run(rest, callback);
}

type FetchOptions = NonNullable<Parameters<typeof fetch>[1]>;
type FetchBody = FetchOptions["body"];
type RESTOptions = Omit<FetchOptions, "body" | "method"> & {
    body?: FetchBody | object | number | boolean;
    doNotCache?: boolean;
};

const responseCache = new Map<string, { route: string; data: unknown }>();
let cacheRevision = 0;

export function clearRESTCache(route?: string): void {
    cacheRevision++;

    if (route === undefined) {
        responseCache.clear();
        return;
    }

    for (const [key, entry] of responseCache) {
        if (entry.route === route) responseCache.delete(key);
    }
}

function isStreamingBody(body: RESTOptions["body"]): boolean {
    return typeof body === "function" || (typeof body === "object" && body !== null && (body instanceof ReadableStream || Symbol.asyncIterator in body));
}

function isFetchBody(body: object | number | boolean): body is NonNullable<Exclude<FetchBody, string>> {
    return isStreamingBody(body)
        || body instanceof Blob || body instanceof FormData || body instanceof URLSearchParams
        || body instanceof ArrayBuffer || body instanceof SharedArrayBuffer || ArrayBuffer.isView(body)
        || (typeof Bun !== "undefined" && typeof Bun.Image === "function" && body instanceof Bun.Image);
}

function prepareBody(body: RESTOptions["body"], headers: Headers): FetchBody {
    if (body == null) return body;

    if (typeof body === "string") {
        if (!headers.has("content-type")) {
            try {
                JSON.parse(body);
                headers.set("content-type", "application/json");
            } catch {
                // Plain text uses fetch's default content type.
            }
        }

        return body;
    }

    if (isFetchBody(body)) return body;

    const json = JSON.stringify(body);

    if (json !== undefined && !headers.has("content-type")) headers.set("content-type", "application/json");

    return json;
}

async function getRetryDelay(response: Response): Promise<number | undefined> {
    const retryAfter = response.headers.get("retry-after")?.trim();

    if (retryAfter) {
        const seconds = Number(retryAfter);
        if (Number.isFinite(seconds) && seconds >= 0) return seconds * 1000;

        if (Number.isNaN(seconds)) {
            const time = Date.parse(retryAfter);
            if (Number.isFinite(time)) return Math.max(0, time - Date.now());
        }
    }

    const data = await response.clone().json().catch(() => null);
    if (typeof data !== "object" || data === null || !("retry_after" in data)) return;

    const seconds = data.retry_after;

    if (typeof seconds === "number" && Number.isFinite(seconds) && seconds >= 0) return seconds * 1000;
}

export default class REST {
    readonly authorization: string;

    constructor(
        readonly token: string,
        readonly applicationId: string,
        tokenType?: string | null,
        private readonly version?: number
    ) {
        if (version !== undefined && (!Number.isSafeInteger(version) || version < 1)) throw new RangeError("Discord API version must be a positive integer.");

        this.authorization = `${tokenType ?? "Bot"} ${token}`;
    }

    get<T = any>(path: string, options?: RESTOptions): Promise<T> {
        return this.request<T>("GET", path, options);
    }

    delete<T = any>(path: string, options?: RESTOptions): Promise<T> {
        return this.request<T>("DELETE", path, options);
    }

    put<T = any>(path: string, options?: RESTOptions): Promise<T> {
        return this.request<T>("PUT", path, options);
    }

    post<T = any>(path: string, options?: RESTOptions): Promise<T> {
        return this.request<T>("POST", path, options);
    }

    patch<T = any>(path: string, options?: RESTOptions): Promise<T> {
        return this.request<T>("PATCH", path, options);
    }

    private async request<T>(method: "GET" | "DELETE" | "PUT" | "POST" | "PATCH", path: string, options: RESTOptions = {}): Promise<T> {
        if (!path.startsWith("/")) throw new TypeError("Discord REST paths must start with a slash.");

        const apiPath = this.version === undefined ? "/api/v10" : `/api/v${this.version}`;
        const url = new URL(`${apiOrigin}${apiPath}${path}`);
        if (!url.pathname.startsWith(`${apiPath}/`)) throw new TypeError("Discord REST paths must stay under the API base path.");

        const { doNotCache, body, headers: requestHeaders, signal, cache, ...fetchOptions } = options;
        signal?.throwIfAborted();

        const headers = new Headers(requestHeaders);
        headers.set("authorization", this.authorization);

        const requestBody = prepareBody(body, headers);
        const canCache = !doNotCache && method === "GET" && body == null && cache !== "no-store" && cache !== "only-if-cached" && Object.values(fetchOptions).every(value => value === undefined);
        const cacheKey = canCache ? JSON.stringify([this.version, path, [...headers].sort(([a], [b]) => a.localeCompare(b))]) : undefined;
        const revision = cacheRevision;

        if (cacheKey !== undefined && cache !== "reload" && cache !== "no-cache") {
            const cached = responseCache.get(cacheKey);
            if (cached) return structuredClone(cached.data) as T;
        }

        const init = { ...fetchOptions, body: requestBody, headers, method, signal, cache };
        const canRetry = !isStreamingBody(requestBody);

        for (let retries = 0; ; retries++) {
            const response = await fetch(url.href, init);
            const status = response.status;
            if (Math.floor(status / 100) !== 2 && status !== 429) {
                const json = await response.json() as { "code": number, "message": string };

                throw new Error(`Discord REST Error: ${status} ${method} ${path}\n${JSON.stringify(json, null, 4)}`);
            }

            if (status === 429 && canRetry && retries < maxRateLimitRetries) {
                const delay = await getRetryDelay(response);

                if (delay !== undefined && delay <= 2_147_483_647) {
                    void response.body?.cancel().catch(() => {});
                    await sleep(Math.ceil(delay) + 1000, undefined, { signal: signal ?? undefined });
                    continue;
                }
            }

            if (status === 204) return undefined as T;

            const data = await response.json() as T;

            if (cacheKey !== undefined && revision === cacheRevision && response.ok && !/(?:^|,)\s*no-store\s*(?:,|$)/i.test(response.headers.get("cache-control") ?? "")) {
                responseCache.set(cacheKey, { route: path, data: structuredClone(data) });
            }

            return data;
        }
    }
}
