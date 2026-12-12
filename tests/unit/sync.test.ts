import { describe, expect, it } from "vitest";
import { profileToPayload, userIdFromKey, convertHistory } from "@/lib/roblox/profile";
import { OpenCloudError } from "@/lib/roblox/open-cloud";
import { isAuthorizedSyncRequest } from "@/lib/sync/auth";
import { runSync, type SyncStore, type SyncSummary } from "@/lib/sync/run-sync";
import type { SyncPlayerPayload } from "@/lib/roblox/profile";

// Perfil no formato do DataService do jogo: { data = Profile, lock = { job, time } }.
function gameProfile(overrides: Record<string, unknown> = {}) {
  const block = { matches: 10, wins: 6, roundsWon: 40, kills: 80, deaths: 50, headshots: 20, shots: 2000, hits: 500, damage: 9000, weaponKills: { Rifle: 60, SMG: 20 } };
  return {
    data: {
      schema: 2,
      xp: 12000,
      pvp: block,
      bots: { ...block, matches: 4, wins: 3 },
      rankPvp: 8000,
      rankBots: 1500,
      ranked: { points: 320, wins: 5, losses: 3, matches: 8, abandons: 1, peak: 350 },
      history: [{ t: 1765360000, r: "w", q: "Competitivo", m: "5v5", map: "Porto", s: [7, 4], k: 18, d: 9, hs: 6, dmg: 2100, mvp: true, rk: 30 }],
      firstJoin: 1763600000,
      lastJoin: 1765360000,
      // campos privados que NÃO podem sair:
      wallet: { crystals: 999, bought: 10, spent: 5, earnDay: 1, earnedToday: 2 },
      inventory: { skins: { Ouro: true } },
      premium: { receipts: ["compra-123"] },
      settings: { sensitivity: 0.5 },
      missions: {},
      ...overrides,
    },
    lock: { job: "abc", time: 1765360000 },
  };
}

const identity = { robloxUserId: 42, username: "falcao", displayName: "Falcão", revisionId: "rev-1" };

describe("profileToPayload", () => {
  it("extrai só os campos públicos", () => {
    const p = profileToPayload(gameProfile(), identity)!;
    expect(Object.keys(p).sort()).toEqual(
      ["bots", "display_name", "first_seen_at", "last_seen_at", "profile_revision", "pvp", "ranked", "recent_matches", "roblox_user_id", "username", "xp"].sort(),
    );
    const serialized = JSON.stringify(p);
    for (const secret of ["crystals", "compra-123", "inventory", "sensitivity", "wallet", "receipts", "abc"]) {
      expect(serialized).not.toContain(secret);
    }
    expect(p).toMatchObject({
      roblox_user_id: 42,
      display_name: "Falcão",
      xp: 12000,
      pvp: { points: 8000, matches: 10, wins: 6, rounds_won: 40 },
      bots: { points: 1500, matches: 4 },
      ranked: { points: 320, peak: 350, matches: 8, wins: 5, losses: 3 },
      first_seen_at: new Date(1763600000 * 1000).toISOString(),
    });
  });

  it("converte o histórico compacto do jogo", () => {
    const [m] = profileToPayload(gameProfile(), identity)!.recent_matches;
    expect(m).toEqual({
      playedAt: new Date(1765360000 * 1000).toISOString(),
      result: "win",
      queue: "Competitivo",
      map: "Porto",
      score: [7, 4],
      kills: 18,
      deaths: 9,
      headshots: 6,
      damage: 2100,
      mvp: true,
      vsBots: false,
      rankDelta: 30,
    });
  });

  it("descarta registros de histórico irreconhecíveis e limita a 10", () => {
    const valid = { t: 1765360000, r: "l", q: "Bomba", s: [3, 5] };
    const history = [{ t: "x" }, { ...valid, q: "ModoNovo" }, ...Array.from({ length: 12 }, () => valid)];
    expect(convertHistory(history)).toHaveLength(8); // 10 primeiros, menos os 2 inválidos
  });

  it("corrige incoerências que o banco recusaria", () => {
    const p = profileToPayload(
      gameProfile({
        pvp: { matches: 3, wins: 9, kills: 2, headshots: 7, shots: 10, hits: 50, weaponKills: { Rifle: 2, "../x": 5, SMG: -1 } },
        ranked: { points: 500, peak: 100, matches: 2, wins: 3, losses: 4 },
        firstJoin: 2000000000,
        lastJoin: 1000000000,
      }),
      identity,
    )!;
    expect(p.pvp).toMatchObject({ matches: 3, wins: 3, kills: 2, headshots: 2, shots: 10, hits: 10, weapon_kills: { Rifle: 2 } });
    expect(p.ranked).toEqual({ points: 500, peak: 500, matches: 2, wins: 2, losses: 0 });
    expect(p.last_seen_at).toBe(p.first_seen_at);
  });

  it("aceita perfil antigo com campos faltando (usa zero)", () => {
    const p = profileToPayload({ data: { xp: 50 } }, identity)!;
    expect(p.pvp.matches).toBe(0);
    expect(p.ranked).toEqual({ points: 0, peak: 0, matches: 0, wins: 0, losses: 0 });
    expect(p.recent_matches).toEqual([]);
    expect(p.first_seen_at).toBeNull();
  });

  it("recusa valores que não são perfil", () => {
    expect(profileToPayload(null, identity)).toBeNull();
    expect(profileToPayload("texto", identity)).toBeNull();
    expect(profileToPayload({ data: [] }, identity)).toBeNull();
  });
});

describe("userIdFromKey", () => {
  it("lê a chave u_{userId} do jogo", () => {
    expect(userIdFromKey("u_42")).toBe(42);
    for (const bad of ["42", "u_", "u_0", "u_-1", "u_1e3", "user_42", "u_42 ", "u_99999999999999999"]) {
      expect(userIdFromKey(bad)).toBeNull();
    }
  });
});

function fakeStore(failOn?: (batch: SyncPlayerPayload[]) => boolean) {
  const batches: SyncPlayerPayload[][] = [];
  const runs: SyncSummary[] = [];
  const store: SyncStore = {
    async upsertPlayers(players) {
      if (failOn?.(players)) throw new Error("db");
      batches.push(players);
      return players.length;
    },
    async recordRun(run) {
      runs.push(run);
    },
  };
  return { store, batches, runs };
}

function fakeOpenCloud(opts: { pvp: string[]; bots: string[]; missing?: number[]; noUser?: number[]; broken?: number[]; listFails?: boolean }) {
  return {
    async listOrderedEntries(store: string) {
      if (opts.listFails) throw new OpenCloudError("Open Cloud recusou a chave (HTTP 403).", 403, false);
      const ids = store === "RankPvP_v1" ? opts.pvp : opts.bots;
      return ids.map((id, i) => ({ id, value: 1000 - i }));
    },
    async getEntry(_store: string, key: string) {
      const id = Number(key.slice(2));
      if (opts.broken?.includes(id)) throw new OpenCloudError("Open Cloud indisponível (HTTP 503).", 503, true);
      if (opts.missing?.includes(id)) return null;
      return { value: gameProfile(), revisionId: `rev-${id}` };
    },
    async getUser(id: number) {
      return opts.noUser?.includes(id) ? null : { name: `user${id}`, displayName: `Jogador ${id}` };
    },
  };
}

const clock = () => {
  let t = Date.parse("2026-12-13T10:00:00Z");
  return () => new Date((t += 1000));
};

describe("runSync", () => {
  it("junta os rankings sem duplicar, grava em lotes e registra a execução", async () => {
    const { store, batches, runs } = fakeStore();
    const summary = await runSync({
      openCloud: fakeOpenCloud({ pvp: ["u_1", "u_2", "u_3"], bots: ["u_2", "u_4", "chave-estranha"] }),
      store,
      batchSize: 2,
      now: clock(),
    });
    expect(summary).toMatchObject({ status: "ok", listed: 6, unique: 4, synced: 4, skipped: 1, failed: 0 });
    expect(batches.map((b) => b.map((p) => p.roblox_user_id))).toEqual([[1, 2], [3, 4]]);
    expect(runs).toEqual([summary]);
  });

  it("pula jogador sem perfil ou sem usuário, sem parar os outros", async () => {
    const { store } = fakeStore();
    const summary = await runSync({
      openCloud: fakeOpenCloud({ pvp: ["u_1", "u_2", "u_3"], bots: [], missing: [2], noUser: [3] }),
      store,
      now: clock(),
    });
    expect(summary).toMatchObject({ status: "ok", synced: 1, skipped: 2, failed: 0 });
  });

  it("falha de um jogador no Open Cloud vira 'partial'", async () => {
    const { store } = fakeStore();
    const summary = await runSync({ openCloud: fakeOpenCloud({ pvp: ["u_1", "u_2"], bots: [], broken: [2] }), store, now: clock() });
    expect(summary).toMatchObject({ status: "partial", synced: 1, failed: 1 });
  });

  it("falha do banco num lote conta como falha daquele lote", async () => {
    const { store } = fakeStore((batch) => batch.some((p) => p.roblox_user_id === 3));
    const summary = await runSync({ openCloud: fakeOpenCloud({ pvp: ["u_1", "u_2", "u_3"], bots: [] }), store, batchSize: 2, now: clock() });
    expect(summary).toMatchObject({ status: "partial", synced: 2, failed: 1 });
  });

  it("sem acesso aos rankings, falha inteira com mensagem segura", async () => {
    const { store, runs } = fakeStore();
    const summary = await runSync({ openCloud: fakeOpenCloud({ pvp: [], bots: [], listFails: true }), store, now: clock() });
    expect(summary.status).toBe("failed");
    expect(summary.message).toContain("HTTP 403");
    expect(runs).toHaveLength(1);
  });

  it("rodar duas vezes gera o mesmo payload (base da idempotência)", async () => {
    const a = fakeStore();
    const b = fakeStore();
    const oc = fakeOpenCloud({ pvp: ["u_1", "u_2"], bots: ["u_3"] });
    await runSync({ openCloud: oc, store: a.store, now: clock() });
    await runSync({ openCloud: oc, store: b.store, now: clock() });
    expect(a.batches).toEqual(b.batches);
  });
});

describe("isAuthorizedSyncRequest", () => {
  const secret = "s".repeat(40);
  it("aceita só Bearer com o segredo exato", () => {
    expect(isAuthorizedSyncRequest(`Bearer ${secret}`, secret)).toBe(true);
    expect(isAuthorizedSyncRequest(`Bearer ${secret}x`, secret)).toBe(false);
    expect(isAuthorizedSyncRequest(secret, secret)).toBe(false);
    expect(isAuthorizedSyncRequest("Basic abc", secret)).toBe(false);
    expect(isAuthorizedSyncRequest(null, secret)).toBe(false);
    expect(isAuthorizedSyncRequest("Bearer ", "")).toBe(false);
  });
});
