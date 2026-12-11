import type { Season } from "@/types/vectra";

// IDs do jogo (docs/HANDOFF.md do repositório Roblox). Universe ID ≠ Place ID:
// - placeId identifica o lugar (usado no link público do jogo);
// - universeId identifica a experiência (usado pelas APIs Open Cloud).
export const ROBLOX_PLACE_ID = process.env.NEXT_PUBLIC_ROBLOX_PLACE_ID || "112185920234035";
export const ROBLOX_UNIVERSE_ID = "10777901150";
export const ROBLOX_GAME_URL = `https://www.roblox.com/games/${ROBLOX_PLACE_ID}`;

export const SITE = {
  name: "Vectra Hub",
  game: "VECTRA",
  description:
    "Ranking, perfis e atualizações do VECTRA, FPS tático por rodadas no Roblox: ataque contra defesa, dois sites e uma bomba.",
  repoUrl: "https://github.com/ARIELLO24/Vectra",
} as const;

/** Temporada atual, copiada de PassConfig.luau (T1). */
export const CURRENT_SEASON: Season = {
  id: "T1",
  name: "Temporada 1",
  subtitle: "Tempestade",
  startsAt: "2026-11-30T00:00:00.000Z",
  endsAt: "2027-02-01T00:00:00.000Z",
};

/** Modos do jogo (MatchConfig + GDD). Descrições curtas a partir das regras do repositório. */
export const GAME_MODES = [
  {
    id: "Bomba",
    name: "Bomba",
    summary: "Ataque contra defesa em dois sites. Primeiro a 5 rodadas, troca de lado na metade.",
  },
  {
    id: "Competitivo",
    name: "Competitivo",
    summary: "Sempre 5v5, primeiro a 7. Vale pontos de ranque, do Bronze à Lenda.",
  },
  {
    id: "Rapida",
    name: "Rápida",
    summary: "Primeiro a 4, compra curta e a mesma arma sorteada para todos a cada rodada.",
  },
  {
    id: "MataMata",
    name: "Mata-mata",
    summary: "Time contra time com renascimento e sem fase de compra.",
  },
  {
    id: "Facas",
    name: "Facas",
    summary: "Mata-mata só no corpo a corpo.",
  },
] as const;
