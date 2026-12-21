import { expect, spyOn, test } from "bun:test";
import type { ServerWebSocket } from "bun";
import Axinite, { type AxiniteConfig } from "../../dist";

type SentPayload =
    { op: 1; d: number | null } |
    { op: 2; d: { shard: [number, number]; token: string; intents: number; properties: Record<string, string> } } |
    { op: 6; d: { session_id: string; seq: number; token: string } };

async function until(check: () => boolean, timeout = 6_000): Promise<void> {
    const deadline = performance.now() + timeout;
    while (!check()) {
        if (performance.now() > deadline) throw new Error("Timed out waiting for Gateway activity.");
        await Bun.sleep(10);
    }
}

function setup(shards: number, maxConcurrency: number, initialRemaining = 20, config: Partial<AxiniteConfig> = {}, rejectResume = false) {
    const messages: { payload: SentPayload; socket: ServerWebSocket<URL>; time: number }[] = [];
    const sockets = new Map<number, ServerWebSocket<URL>>();
    const closeCodes: number[] = [];
    const connectionPaths: string[] = [];
    let remaining = initialRemaining;
    const server = Bun.serve<URL>({
        hostname: "127.0.0.1",
        port: 0,
        fetch(request, server) {
            const url = new URL(request.url);
            connectionPaths.push(url.pathname);
            if (rejectResume && url.pathname === "/resume") return new Response(null, { status: 503 });
            if (server.upgrade(request, { data: url })) return;
            return new Response(null, { status: 400 });
        },
        websocket: {
            open(socket) {
                socket.send(JSON.stringify({ op: 10, d: { heartbeat_interval: 60_000 } }));
            },
            message(socket, raw) {
                const payload = JSON.parse(raw.toString()) as SentPayload;
                messages.push({ payload, socket, time: performance.now() });
                if (payload.op === 1) socket.send(JSON.stringify({ op: 11 }));
                if (payload.op === 2) {
                    const [id] = payload.d.shard;
                    sockets.set(id, socket);
                    socket.send(JSON.stringify({ op: 0, t: "READY", s: 100 + id, d: { session_id: `session-${id}`, resume_gateway_url: `${gatewayUrl}resume` } }));
                }
            },
            close(_socket, code) {
                closeCodes.push(code);
            }
        }
    });
    const gatewayUrl = `ws://${server.hostname}:${server.port}/`;
    const fetchGateway = async (...[input, options]: Parameters<typeof fetch>) => {
        expect(String(input)).toMatch(/\/gateway\/bot$/);
        expect(new Headers(options?.headers).get("authorization")).toBe("Bot test-token");
        return Response.json({ url: gatewayUrl, shards, session_start_limit: { total: 20, remaining, reset_after: 600_000, max_concurrency: maxConcurrency } });
    };
    const request = spyOn(globalThis, "fetch").mockImplementation(Object.assign(fetchGateway, { preconnect: fetch.preconnect }));
    const app = new Axinite({ token: "test-token", appId: "test-app", intents: ["GUILDS", "GUILD_MESSAGES"], ...config });

    return {
        app, request, messages, sockets, closeCodes, connectionPaths,
        setRemaining(value: number) { remaining = value; },
        async close() {
            await app.logout();
            request.mockRestore();
            await server.stop(true);
        }
    };
}

test("uses the recommended shard count and spaces out Identify in the same bucket", async () => {
    const gateway = setup(3, 2);
    try {
        await Promise.all([gateway.app.login(), gateway.app.login()]);
        await until(() => gateway.sockets.size === 3);

        const identifies = gateway.messages.flatMap(({ payload, socket, time }) => payload.op === 2 ? [{ data: payload.d, url: socket.data, time }] : []);
        expect(gateway.request).toHaveBeenCalledTimes(1);
        expect(identifies.map(({ data }) => data.shard).sort((a, b) => a[0] - b[0])).toEqual([[0, 3], [1, 3], [2, 3]]);
        for (const { data, url } of identifies) {
            expect(data).toMatchObject({ token: "test-token", intents: 513, properties: { os: process.platform, browser: "axinite", device: "axinite" } });
            expect(url.searchParams.get("v")).toBe("10");
            expect(url.searchParams.get("encoding")).toBe("json");
        }
        const timeFor = (id: number) => identifies.find(({ data }) => data.shard[0] === id)!.time;
        expect(Math.abs(timeFor(1) - timeFor(0))).toBeLessThan(1_000);
        expect(timeFor(2) - timeFor(0)).toBeGreaterThanOrEqual(4_950);

        await gateway.app.logout();
        await until(() => gateway.closeCodes.length === 3);
        expect(gateway.closeCodes).toEqual([1000, 1000, 1000]);
    } finally {
        await gateway.close();
    }
}, 12_000);

test("resumes one shard with its own sequence and keeps the other shard connected", async () => {
    const gateway = setup(4, 2, 20, { shardCount: 2, apiVersion: 9, intents: 513 });
    try {
        await gateway.app.login();
        await until(() => gateway.sockets.size === 2);
        const shard0 = gateway.sockets.get(0)!;
        const shard1 = gateway.sockets.get(1)!;
        shard0.send(JSON.stringify({ op: 0, t: "GUILD_CREATE", d: {}, s: 450 }));
        shard0.send(JSON.stringify({ op: 1, d: null }));
        shard1.send(JSON.stringify({ op: 1, d: null }));
        await until(() => gateway.messages.some(({ payload, socket }) => payload.op === 1 && socket === shard0 && payload.d === 450) && gateway.messages.some(({ payload, socket }) => payload.op === 1 && socket === shard1 && payload.d === 101));

        shard0.send(JSON.stringify({ op: 7, d: null }));
        await until(() => gateway.messages.some(({ payload }) => payload.op === 6));
        const resume = gateway.messages.find(({ payload }) => payload.op === 6)!;
        expect(resume.payload.d).toEqual({ token: "test-token", session_id: "session-0", seq: 450 });
        expect(resume.socket.data.pathname).toBe("/resume");
        expect(resume.socket.data.searchParams.get("v")).toBe("9");
        expect(resume.socket.data.searchParams.get("encoding")).toBe("json");
        expect(gateway.messages.filter(({ payload }) => payload.op === 2)).toHaveLength(2);
        expect(gateway.closeCodes).toEqual([4000]);
    } finally {
        await gateway.close();
    }
}, 10_000);

test("re-identifies through the initial Gateway when the resume connection fails", async () => {
    const gateway = setup(1, 1, 20, {}, true);
    try {
        await gateway.app.login();
        await until(() => gateway.sockets.size === 1);
        gateway.sockets.get(0)!.send(JSON.stringify({ op: 7, d: null }));
        await until(() => gateway.messages.filter(({ payload }) => payload.op === 2).length === 2, 12_000);
        expect(gateway.connectionPaths).toEqual(["/", "/resume", "/"]);
        const identifies = gateway.messages.filter(({ payload }) => payload.op === 2);
        expect(identifies[1]!.time - identifies[0]!.time).toBeGreaterThanOrEqual(4_950);
        expect(gateway.messages.some(({ payload }) => payload.op === 6)).toBe(false);
    } finally {
        await gateway.close();
    }
}, 14_000);

test("rejects insufficient session starts and cancels queued connections on logout", async () => {
    const gateway = setup(2, 1, 1);
    try {
        await expect(gateway.app.login()).rejects.toThrow("only 1 remain");
        expect(gateway.sockets.size).toBe(0);

        gateway.setRemaining(2);
        const cancelled = gateway.app.login().then(() => undefined, (error: unknown) => error);
        await until(() => gateway.sockets.size === 1);
        await gateway.app.logout();
        expect(await cancelled).toBeInstanceOf(Error);
        await until(() => gateway.closeCodes.length === 1);
        expect(gateway.request).toHaveBeenCalledTimes(2);
        expect([...gateway.sockets.keys()]).toEqual([0]);
        expect(gateway.closeCodes).toEqual([1000]);
    } finally {
        await gateway.close();
    }
});

test("validates explicit shard counts before fetching Gateway Bot information", async () => {
    const gateway = setup(2, 1, 20, { shardCount: 1.5 });
    try {
        await expect(gateway.app.login()).rejects.toThrow(RangeError);
        expect(gateway.request).not.toHaveBeenCalled();
    } finally {
        await gateway.close();
    }
});
