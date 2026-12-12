// Conversão das respostas do Supabase para os tipos públicos do site, sempre validando com Zod.
// Funções puras (testadas em tests/unit/supabase-mappers.test.ts).

import { z } from "zod";
import { levelFromXp } from "@/lib/game/rules";
import type { Board, HubOverview, LeaderboardEntry, MatchRecord, PublicPlayer, StatBlock } from "@/types/vectra";

const int = z.coerce.number().int().nonnegative();
const bigint = z.coerce.number().nonnegative().transform((n) => Math.floor(n));

export const leaderboardRowSchema = z.object({
  position: bigint,
  roblox_user_id: bigint,
  display_name: z.string(),
  username: z.string(),
  avatar_url: z.string().nullable(),
  score: bigint,
  matches: bigint,
  wins: bigint,
  xp: bigint,
  total_count: bigint,
});

export function toLeaderboardEntries(rows: unknown[]): { entries: LeaderboardEntry[]; total: number } {
  const parsed = z.array(leaderboardRowSchema).parse(rows);
  return {
    total: parsed[0]?.total_count ?? 0,
    entries: parsed.map((r) => ({
      position: r.position,
      robloxUserId: r.roblox_user_id,
      displayName: r.display_name,
      username: r.username,
      avatarUrl: r.avatar_url,
      score: r.score,
      matches: r.matches,
      wins: r.wins,
      level: levelFromXp(r.xp).level,
    })),
  };
}

const statsRowSchema = z.object({
  board: z.enum(["pvp", "bots"]),
  points: bigint,
  matches: int,
  wins: int,
  rounds_won: int,
  kills: int,
  deaths: int,
  headshots: int,
  shots: bigint,
  hits: bigint,
  damage: bigint,
  weapon_kills: z.record(z.string(), int).catch({}),
});

const rankedRowSchema = z.object({ points: int, peak: int, matches: int, wins: int, losses: int });

const matchRecordSchema: z.ZodType<MatchRecord> = z.object({
  playedAt: z.string(),
  result: z.enum(["win", "loss", "none"]),
  queue: z.enum(["Bomba", "Rapida", "Competitivo", "MataMata", "Facas"]),
  map: z.string().nullable(),
  score: z.tuple([int, int]),
  kills: int,
  deaths: int,
  headshots: int,
  damage: int,
  mvp: z.boolean(),
  vsBots: z.boolean(),
  rankDelta: z.number().nullable(),
});

const oneOrMany = <T extends z.ZodTypeAny>(schema: T) =>
  z.union([schema, z.array(schema)]).nullable().transform((v) => (v === null ? null : Array.isArray(v) ? (v[0] ?? null) : v));

export const playerRowSchema = z.object({
  roblox_user_id: bigint,
  display_name: z.string(),
  username: z.string(),
  avatar_url: z.string().nullable(),
  xp: bigint,
  first_seen_at: z.string().nullable(),
  last_seen_at: z.string().nullable(),
  // Um registro inválido no histórico não derruba o perfil: só é descartado.
  recent_matches: z
    .array(z.unknown())
    .catch([])
    .transform((items) => items.flatMap((item) => {
      const r = matchRecordSchema.safeParse(item);
      return r.success ? [r.data] : [];
    })),
  player_stats: z.array(statsRowSchema).catch([]),
  ranked_stats: oneOrMany(rankedRowSchema).catch(null),
});

const EMPTY_BLOCK: StatBlock = { matches: 0, wins: 0, roundsWon: 0, kills: 0, deaths: 0, headshots: 0, shots: 0, hits: 0, damage: 0, weaponKills: {} };

export function toPublicPlayer(row: unknown): PublicPlayer {
  const p = playerRowSchema.parse(row);
  const block = (board: Board) => {
    const s = p.player_stats.find((x) => x.board === board);
    if (!s) return { block: EMPTY_BLOCK, points: 0 };
    return {
      points: s.points,
      block: {
        matches: s.matches,
        wins: s.wins,
        roundsWon: s.rounds_won,
        kills: s.kills,
        deaths: s.deaths,
        headshots: s.headshots,
        shots: s.shots,
        hits: s.hits,
        damage: s.damage,
        weaponKills: s.weapon_kills,
      },
    };
  };
  const pvp = block("pvp");
  const bots = block("bots");
  const ranked = p.ranked_stats ?? { points: 0, peak: 0, matches: 0, wins: 0, losses: 0 };
  return {
    robloxUserId: p.roblox_user_id,
    displayName: p.display_name,
    username: p.username,
    avatarUrl: p.avatar_url,
    xp: p.xp,
    pvp: pvp.block,
    bots: bots.block,
    rankPvp: pvp.points,
    rankBots: bots.points,
    ranked,
    history: p.recent_matches,
    firstSeen: p.first_seen_at,
    lastSeen: p.last_seen_at,
  };
}

const overviewRowSchema = z.object({
  ranked_players: bigint,
  match_participations: bigint,
  total_kills: bigint,
  updated_at: z.string().nullable(),
});

export function toOverview(rows: unknown[]): HubOverview {
  const r = overviewRowSchema.parse(rows[0]);
  return {
    rankedPlayers: r.ranked_players,
    matchParticipations: r.match_participations,
    totalKills: r.total_kills,
    updatedAt: r.updated_at,
  };
}
