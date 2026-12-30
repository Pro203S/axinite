import { getRest, type default as REST } from "../api/REST.js";
import type { CNL_InviteCreateData, CNL_Thread } from "../channels/types.js";
import type { GLD_Guild, GLD_IntegrationData, GLD_Role, GLD_SoundboardSound } from "../guilds/types.js";
import type { MSG_Message } from "../messages/types.js";
import type { USR_User } from "../users/types.js";
import CacheStorage from "./cache.js";

function createDispatchCache() {
    return {
        threads: new CacheStorage<string, CNL_Thread>(),
        guilds: new CacheStorage<string, GLD_Guild>(),
        roles: new CacheStorage<string, GLD_Role>(),
        sounds: new CacheStorage<string, GLD_SoundboardSound>(),
        invites: new CacheStorage<string, CNL_InviteCreateData>(),
        messages: new CacheStorage<string, MSG_Message>(),
        users: new CacheStorage<string, USR_User>(),
        integrations: new CacheStorage<string, GLD_IntegrationData>()
    };
}

export type DispatchCache = ReturnType<typeof createDispatchCache>;

const dispatchCaches = new WeakMap<REST, DispatchCache>();

export function getDispatchCache(rest: REST = getRest()): DispatchCache {
    let cache = dispatchCaches.get(rest);
    if (!cache) {
        cache = createDispatchCache();
        dispatchCaches.set(rest, cache);
    }
    return cache;
}
