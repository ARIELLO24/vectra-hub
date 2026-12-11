// DADOS DE DEMONSTRAÇÃO. Nada aqui representa jogadores reais.
// Geração determinística (semente fixa + data de referência fixa): os mesmos dados em todo build,
// teste e máquina. O XP é calculado com as regras reais do jogo (XP_RULES) para que os números
// sejam coerentes entre si (partidas, vitórias, abates, pontos de ranking e nível).

import { XP_RULES } from "@/lib/game/rules";
import type { MatchRecord, PublicPlayer, QueueKind, StatBlock } from "@/types/vectra";

export const FIXTURE_REFERENCE_DATE = "2026-12-10T21:00:00.000Z";
const REFERENCE_MS = Date.parse(FIXTURE_REFERENCE_DATE);
const DAY_MS = 86_400_000;

/** IDs fora do uso: as fixtures nunca linkam para perfis do Roblox (ver DemoNotice). */
const DEMO_ID_BASE = 9_100_000_000;

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type Rng = () => number;
const int = (rng: Rng, min: number, max: number) => Math.floor(rng() * (max - min + 1)) + min;
const pick = <T>(rng: Rng, items: readonly T[]): T => items[Math.floor(rng() * items.length)];

const HANDLES = [
  "Falcão", "Corvo", "Raposa", "Lince", "Tufão", "Granito", "Ônix", "Faísca", "Vetor", "Radar",
  "Cobalto", "Trovão", "Âncora", "Cinza", "Neblina", "Pólvora", "Atalaia", "Bússola", "Cometa", "Delta",
  "Eclipse", "Fênix", "Grafite", "Hélice", "Íris", "Jaguar", "Kilo", "Lótus", "Mercúrio", "Norte",
  "Órbita", "Prisma", "Quartzo", "Ripple", "Sombra", "Titânio", "Urso", "Víbora", "Xisto", "Zênite",
  "Aço", "Brasa", "Coral", "Duna", "Estilha", "Ferrugem", "Garoa", "Horizonte", "Ímã", "Jade",
  "Krypton", "Lâmina", "Maré", "Nitro", "Opala", "Pixel", "Quasar", "Rocha", "Selva", "Tundra",
  "Vulcão", "Xadrez", "Yeti", "Zinco",
] as const;

const GUN_IDS = ["Rifle", "SMG", "Sniper", "Escopeta", "Pistola", "Revolver", "DMR"] as const;
const MELEE_IDS = ["Faca", "Katana", "Sabre", "Gladio"] as const;
const MAPS = ["Porto", "ZonaIndustrial", "PatioCargas", "Estacao"] as const;
const QUEUES: readonly QueueKind[] = ["Bomba", "Rapida", "Competitivo", "MataMata", "Facas"];

function stripAccents(value: string) {
  return value.normalize("NFD").replace(/\p{Diacritic}/gu, "");
}

function makeBlock(rng: Rng, matches: number, skill: number): StatBlock {
  if (matches === 0) {
    return { matches: 0, wins: 0, roundsWon: 0, kills: 0, deaths: 0, headshots: 0, shots: 0, hits: 0, damage: 0, weaponKills: {} };
  }
  const winRate = Math.min(0.85, Math.max(0.15, 0.35 + skill * 0.4 + (rng() - 0.5) * 0.1));
  const wins = Math.round(matches * winRate);
  const roundsWon = wins * 5 + (matches - wins) * int(rng, 1, 3);
  const kills = Math.round(matches * (6 + skill * 12 + rng() * 3));
  const deaths = Math.max(1, Math.round(kills / (0.6 + skill * 1.2 + rng() * 0.2)));
  const headshots = Math.round(kills * (0.15 + skill * 0.3));
  const hits = Math.round(kills * (4 + rng() * 2));
  const shots = Math.round(hits / (0.18 + skill * 0.22));
  const damage = Math.round(kills * (95 + rng() * 25));

  const weaponKills: Record<string, number> = {};
  const favorite = pick(rng, GUN_IDS);
  let left = kills;
  weaponKills[favorite] = Math.round(left * (0.4 + rng() * 0.2));
  left -= weaponKills[favorite];
  for (const id of [...GUN_IDS, ...MELEE_IDS]) {
    if (id === favorite || left <= 0) continue;
    const share = Math.min(left, Math.round(left * rng() * 0.45));
    if (share > 0) {
      weaponKills[id] = share;
      left -= share;
    }
  }
  if (left > 0) weaponKills[favorite] += left;

  return { matches, wins, roundsWon, kills, deaths, headshots, shots, hits, damage, weaponKills };
}

/** XP de partida pelas regras do jogo (DataConfig.XP_*). */
function matchXp(block: StatBlock, vsBots: boolean): number {
  const xp =
    block.matches * XP_RULES.matchPlayed +
    block.wins * XP_RULES.matchWin +
    block.roundsWon * XP_RULES.roundWin +
    block.kills * XP_RULES.kill +
    block.headshots * XP_RULES.headshotBonus;
  return Math.floor(vsBots ? xp * XP_RULES.botMultiplier : xp);
}

function makeHistory(rng: Rng, pvp: number, bots: number, rankedMatches: number, skill: number, lastSeenMs: number): MatchRecord[] {
  const count = Math.min(10, pvp + bots);
  const history: MatchRecord[] = [];
  let t = lastSeenMs;
  for (let i = 0; i < count; i++) {
    const vsBots = bots > 0 && (pvp === 0 || rng() < bots / (pvp + bots));
    let queue = pick(rng, QUEUES);
    if (queue === "Competitivo" && rankedMatches === 0) queue = "Bomba";
    const isDm = queue === "MataMata" || queue === "Facas";
    const target = queue === "Competitivo" ? 7 : queue === "Rapida" ? 4 : isDm ? 50 : 5;
    const won = rng() < 0.35 + skill * 0.4;
    const loser = isDm ? int(rng, 20, target - 1) : int(rng, 0, target - 1);
    const score: [number, number] = won ? [target, loser] : [loser, target];
    const kills = isDm ? int(rng, 6, 25) : int(rng, 3, 12 + Math.round(skill * 14));
    const deaths = isDm ? int(rng, 6, 22) : int(rng, 2, 14);
    history.push({
      playedAt: new Date(t).toISOString(),
      result: won ? "win" : "loss",
      queue,
      map: pick(rng, MAPS),
      score,
      kills,
      deaths,
      headshots: Math.round(kills * (0.15 + skill * 0.3)),
      damage: kills * int(rng, 95, 120),
      mvp: won && rng() < 0.3 + skill * 0.3,
      vsBots,
      rankDelta: queue === "Competitivo" ? (won ? 25 : -int(rng, 14, 20)) : null,
    });
    t -= int(rng, 25, 600) * 60_000;
  }
  return history;
}

export function generatePlayers(count: number = HANDLES.length, seed = 2026): PublicPlayer[] {
  const rng = mulberry32(seed);
  const players: PublicPlayer[] = [];
  for (let i = 0; i < count; i++) {
    const handle = HANDLES[i % HANDLES.length];
    const skill = rng();
    const style = rng();
    // ~15% só contra bots, ~10% só PvP, o resto joga os dois.
    const pvpMatches = style < 0.15 ? 0 : int(rng, 4, 160);
    const botMatches = style > 0.9 ? 0 : int(rng, 3, 120);
    const pvp = makeBlock(rng, pvpMatches, skill);
    const bots = makeBlock(rng, botMatches, Math.min(1, skill + 0.25));

    const rankedMatches = pvpMatches > 20 && rng() < 0.65 ? int(rng, 5, Math.min(90, pvpMatches)) : 0;
    const rankedWins = Math.round(rankedMatches * Math.min(0.8, 0.3 + skill * 0.5));
    const rankedLosses = rankedMatches - rankedWins;
    const points = Math.max(0, rankedWins * 25 - rankedLosses * 17 + int(rng, 0, 60));

    const rankPvp = matchXp(pvp, false);
    const rankBots = matchXp(bots, true);
    const missionsXp = int(rng, 0, 40) * 150;

    const firstSeenMs = REFERENCE_MS - int(rng, 8, 23) * DAY_MS;
    const lastSeenMs = REFERENCE_MS - int(rng, 0, 6) * DAY_MS - int(rng, 0, 23) * 3_600_000;
    const suffix = String(int(rng, 1, 99)).padStart(2, "0");

    players.push({
      robloxUserId: DEMO_ID_BASE + i + 1,
      displayName: handle,
      username: `Demo_${stripAccents(handle)}${suffix}`,
      avatarUrl: null,
      xp: rankPvp + rankBots + missionsXp,
      pvp,
      bots,
      rankPvp,
      rankBots,
      ranked: {
        points,
        wins: rankedWins,
        losses: rankedLosses,
        matches: rankedMatches,
        peak: points + (rankedMatches > 0 ? int(rng, 0, 80) : 0),
      },
      history: makeHistory(rng, pvpMatches, botMatches, rankedMatches, skill, lastSeenMs),
      firstSeen: new Date(firstSeenMs).toISOString(),
      lastSeen: new Date(lastSeenMs).toISOString(),
    });
  }
  return players;
}

/** Instância única usada pelo MockProvider. */
export const DEMO_PLAYERS: readonly PublicPlayer[] = generatePlayers();
