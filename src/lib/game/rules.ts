// Espelho das regras do jogo, copiadas do repositório Roblox (ARIELLO24/Vectra):
// - DataConfig.luau (XP e nível)
// - RankConfig.luau (ranque do Competitivo)
// - WeaponConfig.luau / MatchConfig.luau (nomes exibidos)
// Se o jogo mudar essas constantes, atualize aqui e nos testes (tests/unit/rules.test.ts).

export const XP_RULES = {
  kill: 20,
  headshotBonus: 10,
  roundWin: 30,
  matchPlayed: 100,
  matchWin: 200,
  botMultiplier: 0.5,
} as const;

export const LEVEL_BASE = 500;
export const LEVEL_STEP = 150;
export const MAX_LEVEL = 100;

export interface LevelInfo {
  level: number;
  /** XP acumulado dentro do nível atual. */
  current: number;
  /** XP necessário para o próximo nível (0 no nível máximo). */
  required: number;
}

/** Igual a DataConfig.LevelFromXp: o nível n -> n+1 custa LEVEL_BASE + LEVEL_STEP * (n - 1). */
export function levelFromXp(xp: number): LevelInfo {
  let level = 1;
  let remaining = Math.max(0, xp);
  while (level < MAX_LEVEL) {
    const cost = LEVEL_BASE + LEVEL_STEP * (level - 1);
    if (remaining < cost) return { level, current: remaining, required: cost };
    remaining -= cost;
    level += 1;
  }
  return { level, current: 0, required: 0 };
}

export interface Tier {
  id: string;
  name: string;
  /** Cor do elo no jogo (RankConfig.TIERS). */
  color: string;
}

export const TIERS: readonly Tier[] = [
  { id: "Bronze", name: "Bronze", color: "rgb(196 132 86)" },
  { id: "Prata", name: "Prata", color: "rgb(196 206 214)" },
  { id: "Ouro", name: "Ouro", color: "rgb(244 196 72)" },
  { id: "Platina", name: "Platina", color: "rgb(86 212 200)" },
  { id: "Diamante", name: "Diamante", color: "rgb(160 136 255)" },
  { id: "Lenda", name: "Lenda", color: "rgb(255 86 104)" },
];

export const DIVISION_SIZE = 100;
export const DIVISIONS = 3;
const ROMAN = ["I", "II", "III"] as const;

export interface RankInfo {
  tier: Tier;
  division: number | null;
  label: string;
  inDivision: number;
  divisionSize: number;
}

/** Igual a RankConfig.FromPoints. */
export function rankFromPoints(points: number): RankInfo {
  const p = Math.max(0, Math.floor(points));
  const perTier = DIVISION_SIZE * DIVISIONS;
  const index = Math.min(TIERS.length, Math.floor(p / perTier) + 1);
  const tier = TIERS[index - 1];
  if (index === TIERS.length) {
    return { tier, division: null, label: tier.name, inDivision: p - perTier * (TIERS.length - 1), divisionSize: 0 };
  }
  const inTier = p - perTier * (index - 1);
  const division = Math.min(DIVISIONS, Math.floor(inTier / DIVISION_SIZE) + 1);
  return {
    tier,
    division,
    label: `${tier.name} ${ROMAN[division - 1]}`,
    inDivision: inTier - (division - 1) * DIVISION_SIZE,
    divisionSize: DIVISION_SIZE,
  };
}

export const WEAPON_NAMES: Record<string, string> = {
  Faca: "Faca",
  Gladio: "Gládio",
  Sabre: "Sabre",
  Katana: "Katana",
  EspadaLonga: "Espada Longa",
  Bastarda: "Bastarda",
  Pistola: "Pistola",
  Revolver: "Revólver",
  Rifle: "Rifle",
  SMG: "Submetralhadora",
  Escopeta: "Escopeta",
  DMR: "DMR",
  Sniper: "Sniper",
};

export const QUEUE_NAMES: Record<string, string> = {
  Bomba: "Bomba",
  Rapida: "Rápida",
  Competitivo: "Competitivo",
  MataMata: "Mata-mata",
  Facas: "Facas",
};

export const MAP_NAMES: Record<string, string> = {
  Porto: "Porto",
  ZonaIndustrial: "Zona Industrial",
  PatioCargas: "Pátio de Cargas",
  Estacao: "Estação",
};

export function weaponName(id: string): string {
  return WEAPON_NAMES[id] ?? id;
}
export function queueName(id: string): string {
  return QUEUE_NAMES[id] ?? id;
}
export function mapName(id: string | null): string {
  if (!id) return "—";
  return MAP_NAMES[id] ?? id;
}
