export interface GET_GatewayBot {
    "url": string,
    "shards": number,
    "session_start_limit": {
        "total": number,
        "remaining": number,
        "reset_after": number,
        "max_concurrency": number
    }
}

export type GT_GatewayPayload<T extends boolean = false, D, Op extends number> = {
    "op": Op,
    "d": D,
    "s"?: number
} & (T extends true ? { "t": string } : {});

export type GT_ReceiveEvents =
    GT_GatewayPayload<false, number, 1> |
    GT_GatewayPayload<false, { "heartbeat_interval": number; }, 10> |
    GT_GatewayPayload<false, null, 7> |
    GT_GatewayPayload<false, boolean, 9>; // boolean => resumable
