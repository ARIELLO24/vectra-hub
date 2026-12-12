import { describe, expect, it } from "vitest";
import { combineBlocks, derivedStats, topWeapons } from "@/features/players/derived";
import { createMockProvider } from "@/lib/data/mock-provider";
import { DataSourceError } from "@/lib/data/provider";
import { parseLeaderboardParams, parseRobloxUserId } from "@/lib/validation/params";
import type { StatBlock } from "@/types/vectra";

describe("parseLeaderboardParams", () => {
  it("usa padrões seguros para valores ausentes ou inválidos", () => {
    // Padrão: "bots" (DEFAULT_BOARD), porque o ranking PvP do jogo está vazio hoje.
    expect(parseLeaderboardParams({})).toEqual({ board: "bots", q: "", page: 1 });
    expect(parseLeaderboardParams({ board: "admin", page: "-3", q: 42 })).toEqual({ board: "bots", q: "", page: 1 });
    expect(parseLeaderboardParams({ page: "2.5" }).page).toBe(1);
    expect(parseLeaderboardParams({ page: "999999" }).page).toBe(1);
  });

  it("aceita valores válidos e usa o primeiro de parâmetros repetidos", () => {
    expect(parseLeaderboardParams({ board: "ranked", q: "  raposa ", page: "3" })).toEqual({ board: "ranked", q: "raposa", page: 3 });
    expect(parseLeaderboardParams({ board: ["pvp", "bots"] }).board).toBe("pvp");
  });

  it("corta buscas longas", () => {
    expect(parseLeaderboardParams({ q: "x".repeat(500) }).q).toHaveLength(40);
  });
});

describe("parseRobloxUserId", () => {
  it.each(["1", "112185920234", "9100000001"])("aceita %s", (raw) => {
    expect(parseRobloxUserId(raw)).toBe(Number(raw));
  });
  it.each(["0", "-1", "01", "1e3", "0x10", " 12", "abc", "", "99999999999999999"])("rejeita %j", (raw) => {
    expect(parseRobloxUserId(raw)).toBeNull();
  });
});

describe("derivedStats", () => {
  const block = (o: Partial<StatBlock>): StatBlock => ({
    matches: 0, wins: 0, roundsWon: 0, kills: 0, deaths: 0, headshots: 0, shots: 0, hits: 0, damage: 0, weaponKills: {}, ...o,
  });

  it("não inventa números sem base (null em vez de 0%)", () => {
    expect(derivedStats(block({}))).toEqual({ winRate: null, kd: null, accuracy: null, headshotRate: null, damagePerMatch: null });
  });

  it("calcula razões e trata zero mortes", () => {
    const s = derivedStats(block({ matches: 4, wins: 1, kills: 10, deaths: 4, shots: 200, hits: 50, headshots: 3, damage: 1000 }));
    expect(s).toEqual({ winRate: 0.25, kd: 2.5, accuracy: 0.25, headshotRate: 0.3, damagePerMatch: 250 });
    expect(derivedStats(block({ kills: 7 })).kd).toBe(7);
  });

  it("combina blocos e ordena armas de forma estável", () => {
    const merged = combineBlocks(block({ kills: 3, weaponKills: { Rifle: 2, SMG: 1 } }), block({ kills: 2, weaponKills: { SMG: 1, Faca: 1 } }));
    expect(merged.kills).toBe(5);
    expect(topWeapons(merged)).toEqual([
      { id: "Rifle", kills: 2 },
      { id: "SMG", kills: 2 },
      { id: "Faca", kills: 1 },
    ]);
  });
});

describe("MockProvider", () => {
  it("é marcado como demonstração", () => {
    expect(createMockProvider().source).toEqual({ kind: "mock", isDemo: true });
  });

  it("encontra e não encontra jogadores", async () => {
    const provider = createMockProvider();
    expect((await provider.getPlayer(9_100_000_001))?.displayName).toBe("Falcão");
    expect(await provider.getPlayer(1)).toBeNull();
  });

  it("cenário vazio", async () => {
    const provider = createMockProvider("empty");
    expect((await provider.getLeaderboard({ board: "pvp", query: "", page: 1, pageSize: 20 })).total).toBe(0);
    expect((await provider.getOverview()).rankedPlayers).toBe(0);
  });

  it("cenário de erro falha com DataSourceError", async () => {
    const provider = createMockProvider("error");
    await expect(provider.getOverview()).rejects.toBeInstanceOf(DataSourceError);
    await expect(provider.getPlayer(9_100_000_001)).rejects.toBeInstanceOf(DataSourceError);
  });
});
