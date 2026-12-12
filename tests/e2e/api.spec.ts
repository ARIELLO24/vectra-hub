import { expect, test } from "@playwright/test";

test.describe("API de leitura", () => {
  test("GET /api/leaderboard valida parâmetros e expõe só campos públicos", async ({ request }) => {
    const res = await request.get("/api/leaderboard?board=ranked&page=1");
    expect(res.status()).toBe(200);
    const body = await res.json();
    expect(body.source).toEqual({ kind: "mock", isDemo: true });
    expect(body.data.board).toBe("ranked");
    expect(Object.keys(body.data.entries[0]).sort()).toEqual(
      ["avatarUrl", "displayName", "level", "matches", "position", "robloxUserId", "score", "username", "wins"].sort(),
    );

    const fallback = await (await request.get("/api/leaderboard?board=xyz&page=abc")).json();
    expect(fallback.data).toMatchObject({ board: "bots", page: 1 });
  });

  test("GET /api/players/:id responde 400, 404 e 200", async ({ request }) => {
    expect((await request.get("/api/players/abc")).status()).toBe(400);
    expect((await request.get("/api/players/123")).status()).toBe(404);
    const ok = await request.get("/api/players/9100000001");
    expect(ok.status()).toBe(200);
    const body = await ok.json();
    expect(body.data.displayName).toBe("Falcão");
    for (const privateField of ["wallet", "inventory", "premium", "settings", "lock", "receipts"]) {
      expect(body.data).not.toHaveProperty(privateField);
    }
  });
});

test.describe("POST /api/sync", () => {
  test("sem configuração responde 503 sem detalhes", async ({ request }) => {
    const res = await request.post("/api/sync", { headers: { authorization: "Bearer qualquer-coisa" } });
    expect(res.status()).toBe(503);
    expect(await res.json()).toEqual({ error: "not_configured" });
  });

  test("GET (agendador da Vercel) fica fechado sem configuração", async ({ request }) => {
    const res = await request.get("/api/sync", { headers: { authorization: "Bearer qualquer-coisa-longa" } });
    expect(res.status()).toBe(503);
    expect(await res.json()).toEqual({ error: "not_configured" });
  });
});
