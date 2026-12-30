import type { GAT_DispatchEvents, GAT_DispatchPayload } from "../gateway/types.js";
import type { DispatchCache } from "../lib/dispatchCache.js";
import type EventEmitter from "../lib/eventEmitter.js";
import type { MSG_MessageAuthor } from "../messages/types.js";

export default function createDispatchHandler(events: EventEmitter<GAT_DispatchEvents>, cache: DispatchCache): (event: GAT_DispatchPayload) => void {
    const { threads, guilds, roles, sounds, invites, messages, integrations, users } = cache;

    const rememberUser = (user?: MSG_MessageAuthor): void => {
        if (!user) return;
        const cached = users.get(user.id);
        if (cached) {
            users.set(user.id, { ...cached, ...user }, { doNotExpire: true });
            return;
        }
        const { discriminator, global_name } = user;
        if (discriminator !== undefined && global_name !== undefined) users.set(user.id, { ...user, discriminator, global_name }, { doNotExpire: true });
    };

    return (event) => {
        switch (event.t) {
            case "READY":
                rememberUser(event.d.user);
                break;
            case "USER_UPDATE":
                rememberUser(event.d);
                break;
            case "INTERACTION_CREATE":
                if (event.d.type === 1) {
                    rememberUser(event.d.user);
                    break;
                }
                rememberUser(event.d.user ?? event.d.member?.user);
                if ("resolved" in event.d.data) {
                    for (const user of Object.values(event.d.data.resolved?.users ?? {})) rememberUser(user);
                }
                break;
            case "GUILD_MEMBER_ADD":
            case "GUILD_MEMBER_UPDATE":
            case "GUILD_MEMBER_REMOVE":
            case "GUILD_BAN_ADD":
            case "GUILD_BAN_REMOVE":
                rememberUser(event.d.user);
                break;
            case "GUILD_MEMBERS_CHUNK":
                for (const member of event.d.members) rememberUser(member.user);
                break;
            case "THREAD_CREATE":
            case "THREAD_UPDATE":
                threads.set(event.d.id, event.d);
                break;
            case "THREAD_LIST_SYNC":
                for (const thread of event.d.threads) threads.set(thread.id, thread);
                break;
            case "THREAD_DELETE":
                threads.remove(event.d.id);
                break;
            case "GUILD_CREATE":
                if (event.d.unavailable) break;
                guilds.set(event.d.id, event.d);
                for (const role of event.d.roles) roles.set(role.id, role);
                for (const thread of event.d.threads) threads.set(thread.id, thread);
                for (const sound of event.d.soundboard_sounds ?? []) sounds.set(sound.sound_id, sound);
                for (const member of event.d.members ?? []) rememberUser(member.user);
                break;
            case "GUILD_UPDATE":
                guilds.set(event.d.id, event.d);
                for (const role of event.d.roles) roles.set(role.id, role);
                break;
            case "GUILD_DELETE":
                if (!event.d.unavailable) guilds.remove(event.d.id);
                break;
            case "GUILD_ROLE_CREATE":
            case "GUILD_ROLE_UPDATE":
                roles.set(event.d.role.id, event.d.role);
                break;
            case "GUILD_ROLE_DELETE":
                roles.remove(event.d.role_id);
                break;
            case "GUILD_SOUNDBOARD_SOUND_CREATE":
            case "GUILD_SOUNDBOARD_SOUND_UPDATE":
                sounds.set(event.d.sound_id, event.d);
                break;
            case "GUILD_SOUNDBOARD_SOUNDS_UPDATE":
            case "SOUNDBOARD_SOUNDS":
                for (const sound of event.d.soundboard_sounds) sounds.set(sound.sound_id, sound);
                break;
            case "GUILD_SOUNDBOARD_SOUND_DELETE":
                sounds.remove(event.d.sound_id);
                break;
            case "INVITE_CREATE":
                invites.set(event.d.code, event.d);
                break;
            case "INVITE_DELETE":
                invites.remove(event.d.code);
                break;
            case "MESSAGE_CREATE":
                messages.set(event.d.id, event.d);
                if (!event.d.webhook_id) rememberUser(event.d.author);
                for (const { member: _member, ...user } of event.d.mentions ?? []) rememberUser(user);
                break;
            case "MESSAGE_UPDATE": {
                const message = messages.get(event.d.id);
                if (message) messages.set(event.d.id, { ...message, ...event.d });
                for (const { member: _member, ...user } of event.d.mentions ?? []) rememberUser(user);
                break;
            }
            case "MESSAGE_DELETE":
                messages.remove(event.d.id);
                break;
            case "MESSAGE_DELETE_BULK":
                for (const id of event.d.ids) messages.remove(id);
                break;
            case "INTEGRATION_CREATE":
            case "INTEGRATION_UPDATE":
                integrations.set(event.d.id, event.d);
                break;
            case "INTEGRATION_DELETE":
                integrations.remove(event.d.id);
                break;
        }

        const args = [event.d] as GAT_DispatchEvents[typeof event.t];
        events.emit(event.t, ...args);
    };
}
