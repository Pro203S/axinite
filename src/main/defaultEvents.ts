import type { GAT_DispatchPayload } from "../gateway/types.js";
import type CacheStorage from "../lib/cache.js";
import type { DispatchCache } from "../lib/dispatchCache.js";
import type EventEmitter from "../lib/eventEmitter.js";
import type { MSG_Message } from "../messages/types.js";
import type { DispatchEvents } from "./types.js";

function takeCached<T>(cache: CacheStorage<string, T>, key: string): T | undefined {
    const value = cache.get(key);
    cache.remove(key);
    return value;
}

export default function createDispatchHandler(events: EventEmitter<DispatchEvents>, cache: DispatchCache): (event: GAT_DispatchPayload) => void {
    const { threads, guilds, roles, sounds, invites, messages, integrations } = cache;

    return (event) => {
        switch (event.t) {
            case "THREAD_CREATE":
            case "THREAD_UPDATE":
                threads.set(event.d.id, event.d);
                break;
            case "THREAD_LIST_SYNC":
                for (const thread of event.d.threads) threads.set(thread.id, thread);
                break;
            case "THREAD_DELETE": {
                const thread = takeCached(threads, event.d.id);
                if (thread) events.emit("THREAD_DELETE", { ...thread, ...event.d });
                return;
            }
            case "GUILD_CREATE":
                if (event.d.unavailable) break;
                guilds.set(event.d.id, event.d);
                for (const role of event.d.roles) roles.set(role.id, role);
                for (const thread of event.d.threads) threads.set(thread.id, thread);
                for (const sound of event.d.soundboard_sounds ?? []) sounds.set(sound.sound_id, sound);
                break;
            case "GUILD_UPDATE":
                guilds.set(event.d.id, event.d);
                for (const role of event.d.roles) roles.set(role.id, role);
                break;
            case "GUILD_DELETE": {
                const guild = event.d.unavailable ? guilds.get(event.d.id) : takeCached(guilds, event.d.id);
                if (guild) events.emit("GUILD_DELETE", { ...guild, ...event.d });
                return;
            }
            case "GUILD_ROLE_CREATE":
            case "GUILD_ROLE_UPDATE":
                roles.set(event.d.role.id, event.d.role);
                break;
            case "GUILD_ROLE_DELETE": {
                const role = takeCached(roles, event.d.role_id);
                if (role) events.emit("ROLE_DELETE", role);
                break;
            }
            case "GUILD_SOUNDBOARD_SOUND_CREATE":
            case "GUILD_SOUNDBOARD_SOUND_UPDATE":
                sounds.set(event.d.sound_id, event.d);
                break;
            case "GUILD_SOUNDBOARD_SOUNDS_UPDATE":
            case "SOUNDBOARD_SOUNDS":
                for (const sound of event.d.soundboard_sounds) sounds.set(sound.sound_id, sound);
                break;
            case "GUILD_SOUNDBOARD_SOUND_DELETE": {
                const sound = takeCached(sounds, event.d.sound_id);
                if (sound) events.emit("GUILD_SOUNDBOARD_SOUND_DELETE", sound);
                return;
            }
            case "INVITE_CREATE":
                invites.set(event.d.code, event.d);
                break;
            case "INVITE_DELETE": {
                const invite = takeCached(invites, event.d.code);
                if (invite) events.emit("INVITE_DELETE", { ...invite, ...event.d });
                return;
            }
            case "MESSAGE_CREATE":
                messages.set(event.d.id, event.d);
                break;
            case "MESSAGE_UPDATE": {
                const message = messages.get(event.d.id);
                if (message) messages.set(event.d.id, { ...message, ...event.d });
                break;
            }
            case "MESSAGE_DELETE": {
                const message = takeCached(messages, event.d.id);
                if (message) events.emit("MESSAGE_DELETE", { ...message, ...event.d });
                return;
            }
            case "MESSAGE_DELETE_BULK": {
                const deleted: MSG_Message[] = [];
                for (const id of event.d.ids) {
                    const message = takeCached(messages, id);
                    if (message) deleted.push(message);
                }
                events.emit("MESSAGE_DELETE_BULK", deleted);
                return;
            }
            case "INTEGRATION_CREATE":
            case "INTEGRATION_UPDATE":
                integrations.set(event.d.id, event.d);
                break;
            case "INTEGRATION_DELETE": {
                const integration = takeCached(integrations, event.d.id);
                if (integration) events.emit("INTEGRATION_DELETE", { ...integration, ...event.d });
                return;
            }
        }

        // All remaining event names and payloads match the public dispatch type.
        const args = [event.d] as DispatchEvents[typeof event.t];
        events.emit(event.t, ...args);
    };
}
