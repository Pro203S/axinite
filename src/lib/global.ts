import { AsyncLocalStorage } from "node:async_hooks";
import type REST from "../api/REST.js";
import type { CNL_ChannelInfoData } from "../channels/types.js";
import type Gateway from "../gateway/index.js";
import type { AxiniteConfig } from "../index.js";

export type AxiniteGlobalConfig = Omit<AxiniteConfig, "appId" | "token">;

export type CacheEntry = {
    value: unknown;
    expiresAt: number;
    timer?: ReturnType<typeof setTimeout>;
};

export const globals = {
    config: {} as AxiniteGlobalConfig,
    commandSync: Promise.resolve(),
    cacheEntries: new Map<string, CacheEntry>(),
    currentRest: undefined as REST | undefined,
    restContext: new AsyncLocalStorage<REST>(),
    restResponseCache: new Map<string, { route: string; data: unknown }>(),
    restCacheRevision: 0,
    gateways: new Map<REST, Gateway>(),
    queuedGuildMemberRequests: new Set<string>(),
    guildMemberCooldowns: new Map<string, { retryAt: number; timer: NodeJS.Timeout }>(),
    channelInfoRequests: new WeakMap<Gateway, Map<string, Promise<CNL_ChannelInfoData>>>()
};
