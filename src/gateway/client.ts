import { getGateway } from "./index.js";
import type { GAT_DispatchEvents, GAT_RateLimitedData, GAT_SendEvents, GET_GatewayBot } from "./types.js";
import { getRest } from "../api/REST.js";
import type { GLD_MembersChunkData, GLD_SoundboardSound } from "../guilds/types.js";
import type { CNL_ChannelInfoData, CNL_ChannelInfoField } from "../channels/types.js";
import AxiniteGatewayError from "../errors/AxiniteGatewayError.js";
import AxiniteRESTError from "../errors/AxiniteRESTError.js";
import { globals } from "../lib/global.js";
import type Axinite from "../main/index.js";
import type Presence from "../users/builders/presence.js";

// Update Voice State는 voice/voice.ts에 구현

type GetGuildMembersOptions = Partial<{
    "query": string,
    "limit": number,
    "presences": boolean,
    "user_ids": string[]
}>;

const gatewayRequestTimeout = 30_000;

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
            fail(new AxiniteGatewayError(`Discord Gateway member request for guild ${meta.guild_id} was rate limited. Retry after ${retry_after} seconds.`));
        };
        const timer = setTimeout(() => fail(new AxiniteGatewayError(timeoutMessage)), gatewayRequestTimeout).unref();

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

export default class Client {
    constructor(private readonly _app?: Axinite) { }

    private getRest() {
        return this._app ? this._app["_rest"] : getRest();
    }

    async shardInfo() {
        const gateway = await this.getRest().get<GET_GatewayBot>("/gateway/bot", { doNotCache: true });
        const limits = gateway?.session_start_limit;
        if (!limits || !Number.isSafeInteger(gateway.shards) || gateway.shards < 1 || !Number.isSafeInteger(limits.max_concurrency) || limits.max_concurrency < 1 ||
            !Number.isSafeInteger(limits.total) || limits.total < 0 || !Number.isSafeInteger(limits.remaining) || limits.remaining < 0 || !Number.isSafeInteger(limits.reset_after) || limits.reset_after < 0) {
            throw new AxiniteRESTError({ message: "Discord did not return valid Gateway Bot information." }, undefined, undefined, undefined, "GET");
        }
        return { shards: gateway.shards, ...limits };
    }

    setPresence(presence: Presence) {
        const g = getGateway(this.getRest());
        const data = presence.getJSON();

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
    }

    async getGuildMembers(guild_id: string, options?: GetGuildMembersOptions) {
        const { query, limit, presences, user_ids } = options ?? {};
        const memberQuery = user_ids === undefined ? (query ?? "") : undefined;
        const nonce = (Date.now() + Math.round(Math.random() * 100000)).toString();

        const g = getGateway(this.getRest());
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
    }

    async getSoundboardSounds(guild_ids: string[]): Promise<Record<string, GLD_SoundboardSound[]>> {
        const g = getGateway(this.getRest());
        const pending = new Set(guild_ids);
        const result: Record<string, GLD_SoundboardSound[]> = {};
        if (pending.size === 0) return result;

        const payload = { "op": 31, "d": { "guild_ids": [...pending] } } satisfies GAT_SendEvents;
        return requestDispatch(g, "SOUNDBOARD_SOUNDS", payload, data => {
            if (!pending.delete(data.guild_id)) return;

            result[data.guild_id] = data.soundboard_sounds;
            if (pending.size === 0) return result;
        }, "Timed out waiting for Discord Gateway soundboard sounds.");
    }

    async getChannelInfo<const Fields extends readonly CNL_ChannelInfoField[]>(guild_id: string, fields: Fields): Promise<CNL_ChannelInfoData<Fields>["channels"]> {
        const g = getGateway(this.getRest());
        // CHANNEL_INFO has no request ID. Only send one request per guild at a time.
        const { channelInfoRequests } = globals;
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
}
