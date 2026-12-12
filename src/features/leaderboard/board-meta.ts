import { DEFAULT_BOARD, type Board } from "@/types/vectra";

/** Descrições a partir das regras do jogo (DataService.luau / RankConfig.luau). */
export const BOARD_META: Record<Board, { label: string; short: string; scoreLabel: string; description: string }> = {
  pvp: {
    label: "PvP",
    short: "PvP",
    scoreLabel: "XP PvP",
    description: "XP ganho em partidas só entre jogadores reais. Missões não contam.",
  },
  bots: {
    label: "Contra bots",
    short: "Bots",
    scoreLabel: "XP bots",
    description: "XP ganho em partidas com pelo menos um bot. Essas partidas valem metade do XP.",
  },
  ranked: {
    label: "Competitivo",
    short: "Competitivo",
    scoreLabel: "Pontos",
    description: "Pontos de ranque do modo Competitivo: +25 na vitória, −14 a −20 na derrota, do Bronze à Lenda.",
  },
};

export function leaderboardHref(params: { board: Board; q?: string; page?: number }): string {
  const search = new URLSearchParams();
  if (params.board !== DEFAULT_BOARD) search.set("board", params.board);
  if (params.q) search.set("q", params.q);
  if (params.page && params.page > 1) search.set("page", String(params.page));
  const qs = search.toString();
  return qs ? `/leaderboard?${qs}` : "/leaderboard";
}
