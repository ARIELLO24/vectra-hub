import { describe, expect, it } from "vitest";
import { createOpenCloudClient, OpenCloudError } from "@/lib/roblox/open-cloud";

const KEY = "chave-secreta-de-teste-1234567890";

type Handler = (url: URL, init: RequestInit) => Response | Promise<Response>;

function fakeFetch(handlers: Handler[]) {
  const calls: { url: URL; headers: Record<string, string> }[] = [];
  let i = 0;
  const fn = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = new URL(String(input));
    calls.push({ url, headers: (init?.headers ?? {}) as Record<string, string> });
    const handler = handlers[Math.min(i++, handlers.length - 1)];
    return handler(url, init ?? {});
  }) as typeof fetch;
  return { fn, calls };
}

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });

function client(handlers: Handler[], extra: Partial<Parameters<typeof createOpenCloudClient>[0]> = {}) {
  const f = fakeFetch(handlers);
  const sleeps: number[] = [];
  const c = createOpenCloudClient({
    apiKey: KEY,
    universeId: "10777901150",
    fetch: f.fn,
    sleep: async (ms) => void sleeps.push(ms),
    now: () => 0,
    random: () => 0,
    maxRequestsPerMinute: 600,
    ...extra,
  });
  return { c, calls: f.calls, sleeps };
}

describe("createOpenCloudClient", () => {
  it("lista ordered data store com o endpoint, a ordenação e o cabeçalho documentados", async () => {
    const { c, calls } = client([
      () => json({ orderedDataStoreEntries: [{ id: "u_1", value: 900, path: "x" }, { id: "u_2", value: 500 }], nextPageToken: "" }),
    ]);
    const entries = await c.listOrderedEntries("RankPvP_v1", { limit: 50 });
    expect(entries).toEqual([{ id: "u_1", value: 900 }, { id: "u_2", value: 500 }]);
    const { url, headers } = calls[0];
    expect(url.origin + url.pathname).toBe(
      "https://apis.roblox.com/cloud/v2/universes/10777901150/ordered-data-stores/RankPvP_v1/scopes/global/entries",
    );
    expect(url.searchParams.get("orderBy")).toBe("value desc");
    expect(url.searchParams.get("maxPageSize")).toBe("50");
    expect(headers["x-api-key"]).toBe(KEY);
  });

  it("pagina com pageToken e para no limite", async () => {
    const page = (start: number, token: string) => () =>
      json({ orderedDataStoreEntries: Array.from({ length: 100 }, (_, i) => ({ id: `u_${start + i}`, value: 1000 - start - i })), nextPageToken: token });
    const { c, calls } = client([page(1, "p2"), page(101, "p3"), page(201, "")]);
    const entries = await c.listOrderedEntries("RankBots_v1", { limit: 150 });
    expect(entries).toHaveLength(150);
    expect(calls).toHaveLength(2);
    expect(calls[1].url.searchParams.get("pageToken")).toBe("p2");
    expect(calls[1].url.searchParams.get("maxPageSize")).toBe("50"); // só o que falta
  });

  it("lê uma entrada de data store e devolve null em 404", async () => {
    const { c, calls } = client([
      () => json({ value: { data: { xp: 1 } }, revisionId: "rev-9", etag: "e" }),
      () => json({ code: "NOT_FOUND" }, 404),
    ]);
    expect(await c.getEntry("PlayerProfiles_v1", "u_42")).toEqual({ value: { data: { xp: 1 } }, revisionId: "rev-9" });
    expect(calls[0].url.pathname).toBe("/cloud/v2/universes/10777901150/data-stores/PlayerProfiles_v1/entries/u_42");
    expect(await c.getEntry("PlayerProfiles_v1", "u_404")).toBeNull();
  });

  it("lê nome e nome de exibição do usuário", async () => {
    const { c, calls } = client([() => json({ name: "falcao", displayName: "Falcão", premium: true })]);
    expect(await c.getUser(42)).toEqual({ name: "falcao", displayName: "Falcão" });
    expect(calls[0].url.pathname).toBe("/cloud/v2/users/42");
  });

  it("tenta de novo em 429 e 5xx com espera crescente", async () => {
    const { c, sleeps } = client([() => json({}, 429), () => json({}, 503), () => json({ name: "a", displayName: "" })]);
    expect(await c.getUser(1)).toEqual({ name: "a", displayName: "a" });
    expect(sleeps.filter((ms) => ms >= 1000)).toEqual([1000, 2000]);
  });

  it("desiste depois das tentativas e não vaza a chave na mensagem", async () => {
    const { c, calls } = client([() => json({}, 500)], { maxRetries: 2 });
    const error = await c.getUser(1).catch((e) => e);
    expect(error).toBeInstanceOf(OpenCloudError);
    expect(error).toMatchObject({ status: 500, retryable: true });
    expect(calls).toHaveLength(3);
    expect(String(error.message)).not.toContain(KEY);
  });

  it("não tenta de novo em 401/403 (chave errada não insiste)", async () => {
    const { c, calls } = client([() => json({}, 403)]);
    await expect(c.getUser(1)).rejects.toMatchObject({ status: 403, retryable: false });
    expect(calls).toHaveLength(1);
  });

  it("trata falha de rede/timeout como recuperável", async () => {
    const { c } = client([() => Promise.reject(new Error("timeout")), () => json({ name: "ok" })]);
    expect(await c.getUser(1)).toEqual({ name: "ok", displayName: "ok" });
  });

  it("respeita o limite de requisições por minuto", async () => {
    let t = 0;
    const sleeps: number[] = [];
    const c = createOpenCloudClient({
      apiKey: KEY,
      universeId: "1",
      fetch: (async () => json({ name: "a" })) as typeof fetch,
      maxRequestsPerMinute: 60, // 1 por segundo
      now: () => t,
      sleep: async (ms) => {
        sleeps.push(ms);
        t += ms;
      },
    });
    await c.getUser(1);
    await c.getUser(2);
    await c.getUser(3);
    expect(sleeps).toEqual([1000, 1000]);
  });

  it("recusa universeId que não é numérico", () => {
    expect(() => createOpenCloudClient({ apiKey: KEY, universeId: "../x" })).toThrow(OpenCloudError);
  });
});
