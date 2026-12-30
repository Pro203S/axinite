import { setTimeout as sleep } from "node:timers/promises";
import CacheStorage from "../lib/cache.js";

const maxTimerDelay = 2_147_483_647;
const routeBuckets = new CacheStorage<string, string>({ ttl: 0, max: 4096 });
const deadlines = new CacheStorage<string, number>({ ttl: 0, max: 0 });

export function createRateLimitRoute(method: string, pathname: string) {
    const segments = pathname.split("/");
    const [, resource, id, token] = segments;
    const webhookToken = resource === "webhooks" ? token : undefined;
    const interactionCallback = resource === "interactions" && segments[4] === "callback";
    let major = "";
    if (resource === "channels" || resource === "guilds") major = `${resource}/${id ?? ""}`;
    if (resource === "applications" && segments[3] === "guilds") major = `guilds/${segments[4] ?? ""}`;
    if (resource === "webhooks") major = `webhooks/${id ?? ""}/${webhookToken ?? ""}`;
    if (interactionCallback) major = `interactions/${id ?? ""}/${token ?? ""}`;

    if (webhookToken || interactionCallback) segments[3] = ":token";
    const route = segments.map(segment => /^\d+$/.test(segment) ? ":id" : segment).join("/");
    return { key: `${method} ${route}`, major, global: !interactionCallback && !webhookToken };
}

type RateLimitRoute = ReturnType<typeof createRateLimitRoute>;

function routeLimitKeys(route: RateLimitRoute, authorization: string | null): string[] {
    const keys = [JSON.stringify(["route", authorization, route.key, route.major])];
    const bucket = routeBuckets.get(route.key);
    if (bucket) keys.push(JSON.stringify(["bucket", authorization, bucket, route.major]));
    return keys;
}

function globalKey(authorization: string): string {
    return JSON.stringify(["global", authorization]);
}

export async function waitForRateLimit(route: RateLimitRoute, authorization: string, signal?: AbortSignal | null): Promise<void> {
    while (true) {
        const keys = [...routeLimitKeys(route, authorization), ...routeLimitKeys(route, null)];
        if (route.global) keys.push(globalKey(authorization));
        const until = Math.max(...keys.map(key => deadlines.get(key) ?? 0));
        const remaining = Math.ceil(until - performance.now());
        if (remaining <= 0) return;
        await sleep(Math.min(remaining, maxTimerDelay), undefined, { signal: signal ?? undefined });
    }
}

function rememberDelay(key: string, delay: number): void {
    const until = performance.now() + delay;
    if ((deadlines.get(key) ?? 0) >= until) return;
    deadlines.set(key, until, { ttl: delay, ignoreMax: true });
}

function secondsToMilliseconds(seconds: unknown): number | undefined {
    if (typeof seconds !== "number" || !Number.isFinite(seconds) || seconds < 0) return;
    return seconds * 1000;
}

function headerDelay(value: string | null): number | undefined {
    if (!value?.trim()) return;
    return secondsToMilliseconds(Number(value));
}

function resetDelay(headers: Headers): number | undefined {
    const reset = headerDelay(headers.get("x-ratelimit-reset"));
    return headerDelay(headers.get("x-ratelimit-reset-after")) ?? (reset === undefined ? undefined : Math.max(0, reset - Date.now()));
}

export async function recordRateLimit(route: RateLimitRoute, authorization: string, response: Response): Promise<boolean> {
    const { headers, status } = response;
    const bucket = headers.get("x-ratelimit-bucket");
    if (bucket) routeBuckets.set(route.key, bucket, { doNotExpire: true });

    if (status !== 429) {
        const delay = headers.get("x-ratelimit-remaining") === "0" ? resetDelay(headers) : undefined;
        if (delay !== undefined && delay > 0 && delay <= maxTimerDelay) {
            for (const key of routeLimitKeys(route, authorization)) rememberDelay(key, delay);
        }
        return false;
    }

    const rawRetryAfter = headers.get("retry-after");
    const retryAt = rawRetryAfter && Number.isNaN(Number(rawRetryAfter)) ? Date.parse(rawRetryAfter) : NaN;
    const rateLimit = await response.clone().json().catch(() => null) as { retry_after?: unknown; global?: unknown } | null;
    const delay = headerDelay(rawRetryAfter) ?? (Number.isFinite(retryAt) ? Math.max(0, retryAt - Date.now()) : undefined) ?? secondsToMilliseconds(rateLimit?.retry_after);
    if (delay === undefined || delay > maxTimerDelay) return false;

    const scope = headers.get("x-ratelimit-scope");
    if (route.global && (headers.get("x-ratelimit-global") === "true" || scope === "global" || rateLimit?.global === true)) {
        rememberDelay(globalKey(authorization), delay);
    } else {
        for (const key of routeLimitKeys(route, scope === "shared" ? null : authorization)) rememberDelay(key, delay);
    }
    return true;
}
