import type { CNL_InviteCreateData, CNL_Thread } from "../channels/types.js";
import type { GAT_DispatchEvents } from "../gateway/types.js";
import type { GLD_Guild, GLD_IntegrationData, GLD_Role, GLD_SoundboardSound } from "../guilds/types.js";
import type { MSG_Message } from "../messages/types.js";

export type DispatchEvents = Omit<GAT_DispatchEvents,
    "THREAD_DELETE" | "GUILD_DELETE" | "ROLE_DELETE" | "GUILD_SOUNDBOARD_SOUND_DELETE" | 
    "INVITE_DELETE" | "MESSAGE_DELETE" | "MESSAGE_DELETE_BULK" | "INTEGRATION_DELETE"
> & {
    "THREAD_DELETE": [CNL_Thread],
    "GUILD_DELETE": [GLD_Guild],
    "ROLE_DELETE": [GLD_Role],
    "GUILD_SOUNDBOARD_SOUND_DELETE": [GLD_SoundboardSound],
    "INVITE_DELETE": [CNL_InviteCreateData],
    "MESSAGE_DELETE": [MSG_Message],
    "MESSAGE_DELETE_BULK": [MSG_Message[]],
    "INTEGRATION_DELETE": [GLD_IntegrationData]
};
