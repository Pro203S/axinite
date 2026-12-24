import { strictEqual } from "node:assert/strict";
import { AsyncLocalStorage } from "node:async_hooks";

type DiscordErrorBody = { code?: number; retry_after?: number };

type Attempt = {
    fetchStartMs: number;
    matchesGatewayInteraction: boolean;
    fetchEndMs?: number;
    status?: number;
    retryAfterHeader?: string | null;
    errorBody?: Promise<DiscordErrorBody | undefined>;
};

type Trace = {
    interaction: { id: string; token: string };
    handlerStartedAt: number;
    attempts: Attempt[];
};

const traceStorage = new AsyncLocalStorage<Trace>();

globalThis.fetch = new Proxy<typeof globalThis.fetch>(globalThis.fetch, {
    async apply(fetch, _thisArg, args: Parameters<typeof globalThis.fetch>): Promise<Response> {
        const trace = traceStorage.getStore();
        const [input, init] = args;
        if (!trace || typeof input !== "string" || init?.method !== "POST") return fetch(...args);

        const route = /^https:\/\/discord\.com\/api\/v\d+\/interactions\/([^/]+)\/([^/]+)\/callback$/.exec(input);
        if (!route) return fetch(...args);

        const attempt: Attempt = {
            fetchStartMs: Math.round(performance.now() - trace.handlerStartedAt),
            matchesGatewayInteraction: route[1] === trace.interaction.id && route[2] === trace.interaction.token,
        };
        trace.attempts.push(attempt);

        const response = await fetch(...args);
        attempt.fetchEndMs = Math.round(performance.now() - trace.handlerStartedAt);
        attempt.status = response.status;
        attempt.retryAfterHeader = response.headers.get("retry-after");
        if (!response.ok) {
            attempt.errorBody = response.clone().json().catch(() => undefined) as Promise<DiscordErrorBody | undefined>;
        }
        return response;
    },
});

export async function checkDeferredUpdate(
    interaction: { id: string; token: string },
    acknowledge: () => Promise<void>,
    mode: "immediate" | "delayed" = "immediate",
): Promise<void> {
    const trace: Trace = { interaction, handlerStartedAt: performance.now(), attempts: [] };
    const createdAt = Number((BigInt(interaction.id) >> 22n) + 1_420_070_400_000n);
    const ageAtHandlerMs = Date.now() - createdAt;
    let acknowledged = false;

    try {
        await traceStorage.run(trace, acknowledge);
        acknowledged = true;
    } catch {
        // REST 예외에는 interaction 토큰이 들어 있으므로 HTTP 결과만 기록한다.
    }

    const attempts = await Promise.all(trace.attempts.map(async ({ errorBody, ...attempt }) => {
        const body = await errorBody;
        return { ...attempt, code: body?.code, retryAfterSeconds: body?.retry_after };
    }));
    console.log("[interaction timing]", { mode, id: interaction.id, ageAtHandlerMs, acknowledged, attempts });

    strictEqual(attempts.length > 0 && attempts.every(attempt => attempt.matchesGatewayInteraction), true,
        "Discord 콜백 요청과 Gateway interaction의 ID·토큰 일치 여부를 확인하세요.");

    strictEqual(attempts.at(-1)?.status, 204, "즉시 콜백이 실패했습니다. interaction timing 로그를 확인하세요.");
    strictEqual(acknowledged, true, "Discord가 수락한 콜백을 Axinite가 완료하지 못했습니다.");
}
