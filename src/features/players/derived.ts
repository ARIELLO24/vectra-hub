import type { StatBlock } from "@/types/vectra";

function ratio(numerator: number, denominator: number): number | null {
  if (denominator <= 0) return null;
  return numerator / denominator;
}

/** Estatísticas derivadas. null quando não há base para o cálculo (evita "0%" enganoso). */
export function derivedStats(block: StatBlock) {
  return {
    winRate: ratio(block.wins, block.matches),
    // Sem mortes: K/D = abates (convenção comum); sem abates nem mortes: sem dado.
    kd: block.deaths > 0 ? block.kills / block.deaths : block.kills > 0 ? block.kills : null,
    accuracy: ratio(block.hits, block.shots),
    headshotRate: ratio(block.headshots, block.kills),
    damagePerMatch: ratio(block.damage, block.matches),
  };
}

export function combineBlocks(a: StatBlock, b: StatBlock): StatBlock {
  const weaponKills: Record<string, number> = { ...a.weaponKills };
  for (const [id, n] of Object.entries(b.weaponKills)) weaponKills[id] = (weaponKills[id] ?? 0) + n;
  return {
    matches: a.matches + b.matches,
    wins: a.wins + b.wins,
    roundsWon: a.roundsWon + b.roundsWon,
    kills: a.kills + b.kills,
    deaths: a.deaths + b.deaths,
    headshots: a.headshots + b.headshots,
    shots: a.shots + b.shots,
    hits: a.hits + b.hits,
    damage: a.damage + b.damage,
    weaponKills,
  };
}

/** Armas ordenadas por abates (desc), desempate pelo id para ordem estável. */
export function topWeapons(block: StatBlock, limit = 5): { id: string; kills: number }[] {
  return Object.entries(block.weaponKills)
    .filter(([, kills]) => kills > 0)
    .map(([id, kills]) => ({ id, kills }))
    .sort((x, y) => y.kills - x.kills || x.id.localeCompare(y.id))
    .slice(0, limit);
}
