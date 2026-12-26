import { getGateway } from "./index.js";
import type { GAT_DispatchEvents, GAT_RateLimitedData, GAT_SendEvents } from "../api/gateway.js";
import type { GLD_MembersChunkData, GLD_SoundboardSound } from "../guilds/types.js";
import type { USR_PresenceUpdateData } from "../main/index.js";
import type { CNL_ChannelInfoData, CNL_ChannelInfoField } from "../channels/types.js";

// Update Voice State는 voice/voice.ts에 구현

type GetGuildMembersOptions = Partial<{
    "query": string,
    "limit": number,
    "presences": boolean,
    "user_ids": string[]
}>;

const gatewayRequestTimeout = 30_000;
// CHANNEL_INFO has no request ID. Only send one request per guild at a time.
const channelInfoRequests = new WeakMap<ReturnType<typeof getGateway>, Map<string, Promise<CNL_ChannelInfoData>>>();

function requestDispatch<Event extends keyof GAT_DispatchEvents, Result>(gateway: ReturnType<typeof getGateway>, event: Event, payload: GAT_SendEvents, collect: (data: GAT_DispatchEvents[Event][0]) => Result | undefined, timeoutMessage: string): Promise<Result> {
    return new Promise((resolve, reject) => {
        const signal = gateway.signal;
        signal.throwIfAborted();
        const memberRequest = payload.op === 8 ? payload.d : undefined;
        const cleanup = () => {
            clearTimeout(timer);
            signal.removeEventListener("abort", onAbort);
            gateway.offDispatch(event, onDispatch);
            if (memberRequest) gateway.offDispatch("RATE_LIMITED", onRateLimited);
        };
        const fail = (error: unknown) => {
            cleanup();
            reject(error);
        };
        const onDispatch = (...[data]: GAT_DispatchEvents[Event]) => {
            try {
                const result = collect(data);
                if (result === undefined) return;
                cleanup();
                resolve(result);
            } catch (error) {
                fail(error);
            }
        };
        const onAbort = () => fail(signal.reason);
        const onRateLimited = ({ opcode, retry_after, meta }: GAT_RateLimitedData) => {
            if (!memberRequest || opcode !== 8 || meta.guild_id !== memberRequest.guild_id) return;
            if (meta.nonce !== undefined ? meta.nonce !== memberRequest.nonce : memberRequest.query !== "" || memberRequest.limit !== 0) return;
            fail(new Error(`Discord Gateway member request for guild ${meta.guild_id} was rate limited. Retry after ${retry_after} seconds.`));
        };
        const timer = setTimeout(() => fail(new Error(timeoutMessage)), gatewayRequestTimeout).unref();

        signal.addEventListener("abort", onAbort, { once: true });
        gateway.onDispatch(event, onDispatch);
        if (memberRequest) gateway.onDispatch("RATE_LIMITED", onRateLimited);
        try {
            gateway.send(payload);
        } catch (error) {
            fail(error);
        }
    });
}

/**
 * Gateway로 보낼 수 있는 이벤트를 보냅니다.  
 * Identify, Resume, Heartbeat는 Axinite에서 자동으로 핸들합니다.  
 */
const Client = {
    setPresence(data: USR_PresenceUpdateData) {
        const g = getGateway();

        const { status, since = status === "idle" ? Date.now() : null, afk, activities } = data;
        g.send({
            "op": 3,
            "d": {
                since,
                activities: activities.map(({ name, type, url, state }) => ({ name, type, url, state })),
                status,
                afk
            }
        });
    },

    async getGuildMembers(guild_id: string, options?: GetGuildMembersOptions) {
        const { query, limit, presences, user_ids } = options ?? {};
        const memberQuery = user_ids === undefined ? (query ?? "") : undefined;
        const nonce = (Date.now() + Math.round(Math.random() * 100000)).toString();

        const g = getGateway();
        const result: Omit<GLD_MembersChunkData, "chunk_index"> = { guild_id, "chunk_count": 0, "members": [], nonce };
        const payload = {
            "op": 8,
            "d": {
                guild_id,
                "query": memberQuery,
                "limit": memberQuery === undefined ? undefined : (limit ?? (memberQuery === "" ? 0 : 30)),
                presences,
                user_ids,
                nonce
            }
        } satisfies GAT_SendEvents;

        return requestDispatch(g, "GUILD_MEMBERS_CHUNK", payload, data => {
            if (data.nonce !== nonce || data.guild_id !== guild_id) return;

            result.chunk_count = data.chunk_count;
            result.members.push(...data.members);
            if (data.not_found) (result.not_found ??= []).push(...data.not_found);
            if (data.presences) (result.presences ??= []).push(...data.presences);

            if (data.chunk_index >= data.chunk_count - 1) return result;
        }, `Timed out waiting for Discord Gateway guild members for guild ${guild_id}.`);
    },

    async getSoundboardSounds(guild_ids: string[]): Promise<Record<string, GLD_SoundboardSound[]>> {
        const g = getGateway();
        const pending = new Set(guild_ids);
        const result: Record<string, GLD_SoundboardSound[]> = {};
        if (pending.size === 0) return result;

        const payload = { "op": 31, "d": { "guild_ids": [...pending] } } satisfies GAT_SendEvents;
        return requestDispatch(g, "SOUNDBOARD_SOUNDS", payload, data => {
            if (!pending.delete(data.guild_id)) return;

            result[data.guild_id] = data.soundboard_sounds;
            if (pending.size === 0) return result;
        }, "Timed out waiting for Discord Gateway soundboard sounds.");
    },

    async getChannelInfo<const Fields extends readonly CNL_ChannelInfoField[]>(guild_id: string, fields: Fields): Promise<CNL_ChannelInfoData<Fields>["channels"]> {
        const g = getGateway();
        const requests = channelInfoRequests.get(g) ?? new Map<string, Promise<CNL_ChannelInfoData>>();
        channelInfoRequests.set(g, requests);
        const requestedFields = [...new Set(fields)];
        const previous = requests.get(guild_id);

        const payload = { "op": 43, "d": { guild_id, "fields": requestedFields } } satisfies GAT_SendEvents;
        const request = (previous?.catch(() => { }) ?? Promise.resolve()).then(() => requestDispatch(g, "CHANNEL_INFO", payload, data => {
            if (data.guild_id === guild_id) return data;
        }, `Timed out waiting for Discord Gateway channel info for guild ${guild_id}.`));
        requests.set(guild_id, request);

        try {
            return (await request).channels;
        } finally {
            if (requests.get(guild_id) === request) requests.delete(guild_id);
        }
    }
};

export default Client;
