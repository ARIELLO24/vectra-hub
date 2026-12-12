import { describe, expect, it } from "vitest";
import { buildLeaderboard, normalizeSearch, rankPlayers } from "@/features/leaderboard/ranking";
import { generatePlayers } from "@/mocks/fixtures";
import type { PublicPlayer, StatBlock } from "@/types/vectra";

const EMPTY: StatBlock = { matches: 0, wins: 0, roundsWon: 0, kills: 0, deaths: 0, headshots: 0, shots: 0, hits: 0, damage: 0, weaponKills: {} };

function player(id: number, name: string, opts: { pvp?: number; wins?: number; matches?: number; bots?: number; ranked?: number }): PublicPlayer {
  const matches = opts.matches ?? 10;
  return {
    robloxUserId: id,
    displayName: name,
    username: `user_${id}`,
    avatarUrl: null,
    xp: 0,
    pvp: { ...EMPTY, matches, wins: opts.wins ?? 0 },
    bots: { ...EMPTY, matches: opts.bots === undefined ? 0 : 5 },
    rankPvp: opts.pvp ?? 0,
    rankBots: opts.bots ?? 0,
    ranked: { points: opts.ranked ?? 0, wins: 0, losses: 0, matches: opts.ranked === undefined ? 0 : 3, peak: 0 },
    history: [],
    firstSeen: "2026-12-01T00:00:00.000Z",
    lastSeen: "2026-12-01T00:00:00.000Z",
  };
}

const UPDATED = "2026-12-10T00:00:00.000Z";

describe("rankPlayers", () => {
  it("ordena por pontos e desempata por vitórias e depois por id (ordem estável)", () => {
    const players = [
      player(5, "C", { pvp: 500, wins: 2 }), // menor id, menos vitórias
      player(10, "A", { pvp: 500, wins: 5 }),
      player(20, "B", { pvp: 500, wins: 5 }),
      player(40, "D", { pvp: 900, wins: 0 }),
    ];
    const ids = rankPlayers(players, "pvp").map((e) => e.robloxUserId);
    expect(ids).toEqual([40, 10, 20, 5]);
    // A ordem de entrada não muda o resultado.
    expect(rankPlayers([...players].reverse(), "pvp").map((e) => e.robloxUserId)).toEqual(ids);
  });

  it("pvp/bots seguem o jogo: entra quem tem pontos, mesmo sem partidas; sem pontos fica de fora", () => {
    const players = [
      player(1, "Pontos sem partida", { pvp: 0, matches: 0, bots: 125 }),
      player(2, "Partidas sem pontos", { pvp: 0, matches: 3 }),
    ];
    players[0].bots.matches = 0;
    expect(rankPlayers(players, "bots").map((e) => e.robloxUserId)).toEqual([1]);
    expect(rankPlayers(players, "pvp")).toEqual([]);
  });

  it("Competitivo: entra quem jogou partidas competitivas, mesmo com 0 pontos", () => {
    const zero = player(3, "Zerou", { ranked: 0 });
    expect(rankPlayers([zero], "ranked").map((e) => e.robloxUserId)).toEqual([3]);
  });

  it("só inclui quem tem algo naquele ranking", () => {
    const players = [player(1, "Só PvP", { pvp: 100 }), player(2, "Bots", { pvp: 0, matches: 0, bots: 300 })];
    expect(rankPlayers(players, "pvp").map((e) => e.robloxUserId)).toEqual([1]);
    expect(rankPlayers(players, "bots").map((e) => e.robloxUserId)).toEqual([2]);
    expect(rankPlayers(players, "ranked")).toEqual([]);
  });
});

describe("buildLeaderboard", () => {
  const players = Array.from({ length: 45 }, (_, i) => player(i + 1, i === 7 ? "Falcão" : `Jogador ${i + 1}`, { pvp: 1000 - i }));

  it("pagina com tamanho fixo e informa o total", () => {
    const page2 = buildLeaderboard(players, { board: "pvp", query: "", page: 2, pageSize: 20 }, UPDATED);
    expect(page2.entries).toHaveLength(20);
    expect(page2.entries[0].position).toBe(21);
    expect(page2.total).toBe(45);
    expect(page2.totalPages).toBe(3);
  });

  it("limita a página ao intervalo válido", () => {
    expect(buildLeaderboard(players, { board: "pvp", query: "", page: 99, pageSize: 20 }, UPDATED).page).toBe(3);
    expect(buildLeaderboard(players, { board: "pvp", query: "", page: 0, pageSize: 20 }, UPDATED).page).toBe(1);
  });

  it("busca sem acento e sem caixa, mantendo a posição real no ranking", () => {
    const result = buildLeaderboard(players, { board: "pvp", query: "  FALCAO ", page: 1, pageSize: 20 }, UPDATED);
    expect(result.total).toBe(1);
    expect(result.entries[0]).toMatchObject({ displayName: "Falcão", position: 8 });
    expect(result.query).toBe("FALCAO");
  });

  it("busca também pelo @usuário", () => {
    const result = buildLeaderboard(players, { board: "pvp", query: "user_45", page: 1, pageSize: 20 }, UPDATED);
    expect(result.entries.map((e) => e.robloxUserId)).toEqual([45]);
  });

  it("devolve lista vazia com uma página quando nada corresponde", () => {
    const result = buildLeaderboard(players, { board: "pvp", query: "zzz", page: 3, pageSize: 20 }, UPDATED);
    expect(result).toMatchObject({ entries: [], total: 0, totalPages: 1, page: 1 });
  });
});

describe("normalizeSearch", () => {
  it("remove acentos e espaços nas pontas", () => {
    expect(normalizeSearch("  Âncora ")).toBe("ancora");
  });
});

describe("fixtures de demonstração", () => {
  it("são determinísticas", () => {
    expect(generatePlayers()).toEqual(generatePlayers());
  });

  it("são coerentes com as regras do jogo", () => {
    for (const p of generatePlayers()) {
      expect(p.history.length).toBeLessThanOrEqual(10); // DataConfig.HISTORY_MAX
      expect(p.pvp.wins).toBeLessThanOrEqual(p.pvp.matches);
      expect(p.bots.wins).toBeLessThanOrEqual(p.bots.matches);
      expect(p.ranked.wins + p.ranked.losses).toBe(p.ranked.matches);
      expect(p.ranked.peak).toBeGreaterThanOrEqual(p.ranked.points);
      expect(p.xp).toBeGreaterThanOrEqual(p.rankPvp + p.rankBots);
      const weaponKills = Object.values(p.pvp.weaponKills).reduce((a, b) => a + b, 0);
      expect(weaponKills).toBe(p.pvp.kills);
      expect(p.avatarUrl).toBeNull(); // nunca usar foto de alguém real em jogador fictício
      expect(p.username.startsWith("Demo_")).toBe(true);
    }
  });

  it("só expõem campos públicos", () => {
    const keys = Object.keys(generatePlayers(1)[0]).sort();
    expect(keys).toEqual(
      ["avatarUrl", "bots", "displayName", "firstSeen", "history", "lastSeen", "pvp", "rankBots", "rankPvp", "ranked", "robloxUserId", "username", "xp"].sort(),
    );
  });
});
