// Converte o perfil do jogo (PlayerProfiles_v1 → { data = Profile, lock = ... }) no formato público
// gravado pela sincronização. Formato de origem: DataConfig.luau / DataService.luau (repositório do jogo).
//
// PRIVACIDADE: só os campos listados aqui saem do perfil. Carteira, inventário, compras/recibos,
// configurações, missões e a trava de sessão são ignorados de propósito.

import { z } from "zod";
import type { MatchRecord, QueueKind } from "@/types/vectra";

const count = z.coerce.number().catch(0).transform((n) => (Number.isFinite(n) && n > 0 ? Math.floor(n) : 0));

const statBlockSchema = z
  .object({
    matches: count,
    wins: count,
    roundsWon: count,
    kills: count,
    deaths: count,
    headshots: count,
    shots: count,
    hits: count,
    damage: count,
    weaponKills: z.record(z.string(), count).catch({}),
  })
  .partial()
  .catch({});

const QUEUES: readonly QueueKind[] = ["Bomba", "Rapida", "Competitivo", "MataMata", "Facas"];

const matchRecordSchema = z.object({
  t: z.number(),
  r: z.enum(["w", "l", "n"]),
  q: z.string(),
  map: z.string().max(40).nullish(),
  s: z.array(z.number()).min(2),
  k: count.optional(),
  d: count.optional(),
  hs: count.optional(),
  dmg: count.optional(),
  mvp: z.boolean().nullish(),
  bot: z.boolean().nullish(),
  rk: z.number().nullish(),
});

const profileSchema = z.object({
  xp: count,
  pvp: statBlockSchema,
  bots: statBlockSchema,
  rankPvp: count,
  rankBots: count,
  ranked: z
    .object({ points: count, peak: count, matches: count, wins: count, losses: count })
    .partial()
    .catch({}),
  history: z.array(z.unknown()).catch([]),
  firstJoin: z.number().nullish().catch(null),
  lastJoin: z.number().nullish().catch(null),
});

export interface SyncStats {
  points: number;
  matches: number;
  wins: number;
  rounds_won: number;
  kills: number;
  deaths: number;
  headshots: number;
  shots: number;
  hits: number;
  damage: number;
  weapon_kills: Record<string, number>;
}

/** Payload aceito por public.sync_upsert_players (supabase/migrations/*_lifetime_stats_and_sync.sql). */
export interface SyncPlayerPayload {
  roblox_user_id: number;
  display_name: string;
  username: string;
  xp: number;
  first_seen_at: string | null;
  last_seen_at: string | null;
  profile_revision: string | null;
  recent_matches: MatchRecord[];
  pvp: SyncStats;
  bots: SyncStats;
  ranked: { points: number; peak: number; matches: number; wins: number; losses: number };
}

type Block = z.infer<typeof statBlockSchema>;

/** Corrige incoerências que o banco recusaria (CHECKs), em vez de descartar o jogador inteiro. */
function toStats(block: Block, points: number): SyncStats {
  const matches = block.matches ?? 0;
  const kills = block.kills ?? 0;
  const shots = block.shots ?? 0;
  const weapon_kills: Record<string, number> = {};
  for (const [id, n] of Object.entries(block.weaponKills ?? {})) {
    if (/^[A-Za-z0-9_]{1,40}$/.test(id) && n > 0) weapon_kills[id] = n;
  }
  return {
    points,
    matches,
    wins: Math.min(block.wins ?? 0, matches),
    rounds_won: block.roundsWon ?? 0,
    kills,
    deaths: block.deaths ?? 0,
    headshots: Math.min(block.headshots ?? 0, kills),
    shots,
    hits: Math.min(block.hits ?? 0, shots),
    damage: block.damage ?? 0,
    weapon_kills,
  };
}

function toIso(unixSeconds: number | null | undefined): string | null {
  if (typeof unixSeconds !== "number" || !Number.isFinite(unixSeconds) || unixSeconds <= 0) return null;
  const ms = unixSeconds * 1000;
  if (ms > 8.64e15) return null;
  return new Date(ms).toISOString();
}

/** Converte o histórico compacto do jogo (t, r, q, s, k, d...). Registros desconhecidos são ignorados. */
export function convertHistory(raw: unknown[]): MatchRecord[] {
  const out: MatchRecord[] = [];
  for (const item of raw.slice(0, 10)) {
    const parsed = matchRecordSchema.safeParse(item);
    if (!parsed.success) continue;
    const h = parsed.data;
    if (!QUEUES.includes(h.q as QueueKind)) continue;
    const playedAt = toIso(h.t);
    if (!playedAt) continue;
    out.push({
      playedAt,
      result: h.r === "w" ? "win" : h.r === "l" ? "loss" : "none",
      queue: h.q as QueueKind,
      map: h.map ?? null,
      score: [Math.max(0, Math.floor(h.s[0])), Math.max(0, Math.floor(h.s[1]))],
      kills: h.k ?? 0,
      deaths: h.d ?? 0,
      headshots: h.hs ?? 0,
      damage: h.dmg ?? 0,
      mvp: h.mvp === true,
      vsBots: h.bot === true,
      rankDelta: typeof h.rk === "number" && Number.isFinite(h.rk) ? Math.round(h.rk) : null,
    });
  }
  return out;
}

export interface ProfileIdentity {
  robloxUserId: number;
  username: string;
  displayName: string;
  revisionId: string | null;
}

/**
 * Valor bruto do DataStore → payload público. null se não for um perfil reconhecível.
 * Aceita { data = Profile, lock } (formato do DataService) e, por tolerância, o Profile direto.
 */
export function profileToPayload(value: unknown, identity: ProfileIdentity): SyncPlayerPayload | null {
  const record = value && typeof value === "object" && "data" in value ? (value as { data: unknown }).data : value;
  const parsed = profileSchema.safeParse(record);
  if (!parsed.success) return null;
  const p = parsed.data;

  const firstSeen = toIso(p.firstJoin);
  let lastSeen = toIso(p.lastJoin);
  if (firstSeen && lastSeen && lastSeen < firstSeen) lastSeen = firstSeen;

  const rankedMatches = p.ranked.matches ?? 0;
  const rankedWins = Math.min(p.ranked.wins ?? 0, rankedMatches);
  const rankedLosses = Math.min(p.ranked.losses ?? 0, rankedMatches - rankedWins);
  const rankedPoints = p.ranked.points ?? 0;

  return {
    roblox_user_id: identity.robloxUserId,
    display_name: identity.displayName.slice(0, 50) || identity.username,
    username: identity.username.slice(0, 20),
    xp: p.xp,
    first_seen_at: firstSeen,
    last_seen_at: lastSeen,
    profile_revision: identity.revisionId?.slice(0, 100) ?? null,
    recent_matches: convertHistory(p.history),
    pvp: toStats(p.pvp, p.rankPvp),
    bots: toStats(p.bots, p.rankBots),
    ranked: {
      points: rankedPoints,
      peak: Math.max(p.ranked.peak ?? 0, rankedPoints),
      matches: rankedMatches,
      wins: rankedWins,
      losses: rankedLosses,
    },
  };
}

/** Chave do jogo para um jogador: "u_{userId}" (DataService.keyFor). */
export function userIdFromKey(key: string): number | null {
  const match = /^u_([1-9]\d{0,15})$/.exec(key);
  if (!match) return null;
  const id = Number(match[1]);
  return Number.isSafeInteger(id) ? id : null;
}
