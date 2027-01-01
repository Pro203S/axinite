import AxiniteError from "../errors/AxiniteError.js";
import AxiniteRESTError from "../errors/AxiniteRESTError.js";
import AxiniteTypeError from "../errors/AxiniteTypeError.js";
import { globals } from "../lib/global.js";
import { createRateLimitRoute, recordRateLimit, waitForRateLimit } from "./rateLimits.js";

const apiOrigin = "https://discord.com";
const maxRateLimitRetries = 3;

export function setRest(rest: REST): void {
    globals.currentRest = rest;
}

export function getRest(): REST {
    const rest = getScopedRest() ?? globals.currentRest;
    if (!rest) throw new AxiniteError("Axinite has not been initialized.");
    return rest;
}

export function getScopedRest(): REST | undefined {
    return globals.restContext.getStore();
}

export function runWithRest<T>(rest: REST, callback: () => T): T {
    return globals.restContext.run(rest, callback);
}

export function parseSearchParams(params: Record<string, unknown>): `?${string}` {
    const data = new URLSearchParams();

    for (const [key, value] of Object.entries(params)) {
        if (value === undefined) continue;

        data.append(key, typeof value === "object"
            ? JSON.stringify(value)
            : String(value));
    }

    return `?${data.toString()}`;
}

type RESTMethod = "GET" | "DELETE" | "PUT" | "POST" | "PATCH";
type FetchOptions = NonNullable<Parameters<typeof fetch>[1]>;
type FetchBody = FetchOptions["body"];
type RESTOptions = Omit<FetchOptions, "body" | "method"> & {
    body?: FetchBody | object | number | boolean;
    doNotCache?: boolean;
};

export function clearRESTCache(route?: string): void {
    const { restResponseCache } = globals;
    globals.restCacheRevision++;

    if (route === undefined) {
        restResponseCache.clear();
        return;
    }

    for (const [key, entry] of restResponseCache) {
        if (entry.route === route) restResponseCache.delete(key);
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

export default class REST {
    readonly authorization: string;

    constructor(
        readonly token: string,
        readonly applicationId: string,
        tokenType?: string | null,
        private readonly version?: number
    ) {
        if (version !== undefined && (!Number.isSafeInteger(version) || version < 1)) throw new AxiniteTypeError("Discord API version must be a positive integer.");

        this.authorization = `${tokenType ?? "Bot"} ${token}`;
    }

    get<T = any>(path: string, options?: RESTOptions): Promise<T> {
        return this.request<T>("GET", path, options);
    }

    binary(path: string, options?: RESTOptions): Promise<ArrayBuffer> {
        return this.request("GET", path, options, "binary");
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

    private request<T>(method: RESTMethod, path: string, options?: RESTOptions): Promise<T>;
    private request(method: "GET", path: string, options: RESTOptions | undefined, responseType: "binary"): Promise<ArrayBuffer>;
    private async request(method: RESTMethod, path: string, options: RESTOptions = {}, responseType: "json" | "binary" = "json"): Promise<unknown> {
        if (typeof path !== "string" || !path.startsWith("/")) throw new AxiniteTypeError("Discord REST paths must start with a slash.");

        const apiPath = this.version === undefined ? "/api/v10" : `/api/v${this.version}`;
        const url = new URL(`${apiOrigin}${apiPath}${path}`);
        if (!url.pathname.startsWith(`${apiPath}/`)) throw new AxiniteTypeError("Discord REST paths must stay under the API base path.");

        const { doNotCache, body, headers: requestHeaders, signal, cache, ...fetchOptions } = options;
        signal?.throwIfAborted();

        let headers: Headers;
        let requestBody: FetchBody;
        try {
            headers = new Headers(requestHeaders);
            headers.set("authorization", this.authorization);
            requestBody = prepareBody(body, headers);
        } catch (cause) {
            if (cause instanceof AxiniteError) throw cause;
            throw new AxiniteTypeError("Invalid Discord REST request headers or body.", { cause });
        }

        const canCache = !doNotCache && method === "GET" && body == null && cache !== "no-store" && cache !== "only-if-cached" && Object.values(fetchOptions).every(value => value === undefined);
        const cacheKey = canCache ? JSON.stringify([this.version, path, [...headers].sort(([a], [b]) => a.localeCompare(b)), responseType]) : undefined;
        const revision = globals.restCacheRevision;

        if (cacheKey !== undefined && cache !== "reload" && cache !== "no-cache") {
            const cached = globals.restResponseCache.get(cacheKey);
            if (cached) return structuredClone(cached.data);
        }

        const init = { ...fetchOptions, body: requestBody, headers, method, signal, cache };
        const canRetry = !isStreamingBody(requestBody);
        const route = createRateLimitRoute(method, url.pathname.slice(apiPath.length));

        for (let retries = 0; ; retries++) {
            let response: Response | undefined;
            try {
                await waitForRateLimit(route, this.authorization, signal);
                response = await fetch(url.href, init);
                const { status, statusText } = response;
                const retryableLimit = await recordRateLimit(route, this.authorization, response);
                if (retryableLimit && canRetry && retries < maxRateLimitRetries) {
                    void response.body?.cancel().catch(() => {});
                    continue;
                }

                if (!response.ok) {
                    const body: unknown = await response.json().catch(() => ({ message: statusText || "Discord returned an unreadable error response." }));
                    throw new AxiniteRESTError(body, status, undefined, path, method);
                }

                if (status === 204 && responseType === "json") return;

                const data: unknown = responseType === "binary" ? await response.arrayBuffer() : await response.json();

                if (cacheKey !== undefined && revision === globals.restCacheRevision && !/(?:^|,)\s*no-store\s*(?:,|$)/i.test(response.headers.get("cache-control") ?? "")) {
                    globals.restResponseCache.set(cacheKey, { route: path, data: structuredClone(data) });
                }

                return data;
            } catch (cause) {
                signal?.throwIfAborted();
                if (cause instanceof AxiniteError) throw cause;
                const message = response?.ok ? "Discord returned an unreadable REST response." : "Discord REST request failed.";
                throw new AxiniteRESTError({ message }, response?.status, cause, path, method);
            }
        }
    }
}
