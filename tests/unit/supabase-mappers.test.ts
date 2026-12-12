import { describe, expect, it } from "vitest";
import { toLeaderboardEntries, toOverview, toPublicPlayer } from "@/lib/data/supabase-mappers";

describe("toLeaderboardEntries", () => {
  it("converte linhas da função leaderboard() (bigint chega como string)", () => {
    const r = toLeaderboardEntries([
      { position: "1", roblox_user_id: "42", display_name: "Falcão", username: "falcao", avatar_url: null, score: "9000", matches: "10", wins: "6", xp: "1150", total_count: "37" },
    ]);
    expect(r.total).toBe(37);
    expect(r.entries[0]).toEqual({
      position: 1, robloxUserId: 42, displayName: "Falcão", username: "falcao", avatarUrl: null, score: 9000, matches: 10, wins: 6, level: 3,
    });
  });

  it("lista vazia tem total 0", () => {
    expect(toLeaderboardEntries([])).toEqual({ total: 0, entries: [] });
  });

  it("recusa linha malformada", () => {
    expect(() => toLeaderboardEntries([{ position: "x" }])).toThrow();
  });
});

const stats = (board: string, o: Record<string, unknown> = {}) => ({
  board, points: "1000", matches: 10, wins: 6, rounds_won: 40, kills: 80, deaths: 50, headshots: 20, shots: "2000", hits: "500", damage: "9000", weapon_kills: { Rifle: 60 }, ...o,
});

describe("toPublicPlayer", () => {
  const row = {
    roblox_user_id: 42,
    display_name: "Falcão",
    username: "falcao",
    avatar_url: null,
    xp: "12000",
    first_seen_at: "2026-11-20T10:00:00+00:00",
    last_seen_at: null,
    recent_matches: [
      { playedAt: "2026-12-10T09:00:00Z", result: "win", queue: "Bomba", map: "Porto", score: [5, 3], kills: 10, deaths: 4, headshots: 2, damage: 1200, mvp: false, vsBots: false, rankDelta: null },
      { lixo: true },
    ],
    player_stats: [stats("pvp"), stats("bots", { points: "300", matches: 4 })],
    ranked_stats: { points: 320, peak: 350, matches: 8, wins: 5, losses: 3 },
  };

  it("monta o perfil público", () => {
    const p = toPublicPlayer(row);
    expect(p).toMatchObject({ robloxUserId: 42, xp: 12000, rankPvp: 1000, rankBots: 300, lastSeen: null, ranked: { points: 320 } });
    expect(p.pvp).toMatchObject({ matches: 10, roundsWon: 40, shots: 2000, weaponKills: { Rifle: 60 } });
    expect(p.history).toHaveLength(1); // registro inválido descartado, perfil preservado
  });

  it("aceita ranked_stats como array (formato alternativo do PostgREST) ou ausente", () => {
    expect(toPublicPlayer({ ...row, ranked_stats: [{ points: 1, peak: 1, matches: 1, wins: 1, losses: 0 }] }).ranked.points).toBe(1);
    expect(toPublicPlayer({ ...row, ranked_stats: null, player_stats: [] })).toMatchObject({
      ranked: { matches: 0 },
      pvp: { matches: 0 },
      rankPvp: 0,
    });
  });
});

describe("toOverview", () => {
  it("converte hub_overview()", () => {
    expect(toOverview([{ ranked_players: "6", match_participations: "47", total_kills: "0", updated_at: null }])).toEqual({
      rankedPlayers: 6, matchParticipations: 47, totalKills: 0, updatedAt: null,
    });
  });
});
