import { getDispatchCache } from "../lib/dispatchCache.js";
import type Axinite from "../main/index.js";

export default function registerGuildDispatch(app: Axinite) {
    const guildCache = getDispatchCache(app["_rest"]).guilds;
    const roleCache = getDispatchCache(app["_rest"]).roles;
    const soundCache = getDispatchCache(app["_rest"]).sounds;

    app.registerEvent("GUILD_CREATE", (guild) => {
        if (guild.unavailable) return;
        guildCache.set(guild.id, guild);
    });
    app.registerEvent("GUILD_UPDATE", (guild) => {
        guildCache.set(guild.id, guild);
    });
    app.registerEvent("GUILD_DELETE", (guild) => {
        guildCache.remove(guild.id);
    });

    app.registerEvent("GUILD_ROLE_CREATE", ({ role }) => {
        roleCache.set(role.id, role);
    });
    app.registerEvent("GUILD_ROLE_UPDATE", ({ role }) => {
        roleCache.set(role.id, role);
    });
    app.registerEvent("GUILD_ROLE_DELETE", (role) => {
        roleCache.remove(role.role_id);
    })

    app.registerEvent("GUILD_SOUNDBOARD_SOUND_CREATE", (sound) => {
        soundCache.set(sound.sound_id, sound);
    });
    app.registerEvent("GUILD_SOUNDBOARD_SOUND_UPDATE", (sound) => {
        soundCache.set(sound.sound_id, sound);
    });
    app.registerEvent("GUILD_SOUNDBOARD_SOUND_DELETE", (sound) => {
        soundCache.remove(sound.sound_id);
    });
}
