import { levelFromXp } from "@/lib/game/rules";
import type { Board, LeaderboardEntry, LeaderboardPage, LeaderboardQuery, PublicPlayer } from "@/types/vectra";

/** Pontos de um jogador em cada ranking (mesma origem do jogo: rankPvp, rankBots, ranked.points). */
export function scoreFor(player: PublicPlayer, board: Board): number {
  switch (board) {
    case "pvp":
      return player.rankPvp;
    case "bots":
      return player.rankBots;
    case "ranked":
      return player.ranked.points;
  }
}

function matchesFor(player: PublicPlayer, board: Board): { matches: number; wins: number } {
  switch (board) {
    case "pvp":
      return { matches: player.pvp.matches, wins: player.pvp.wins };
    case "bots":
      return { matches: player.bots.matches, wins: player.bots.wins };
    case "ranked":
      return { matches: player.ranked.matches, wins: player.ranked.wins };
  }
}

/** Remove acentos e caixa para a busca ("Falcão" encontra "falcao"). */
export function normalizeSearch(value: string): string {
  return value.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase().trim();
}

/**
 * Ordena um ranking de forma estável: pontos (desc), vitórias (desc), robloxUserId (asc).
 * Quem entra segue a regra do jogo (DataService.WriteRank só grava pontos > 0):
 * - pvp/bots: quem tem pontos > 0 (mesmo com 0 partidas: XP de migração antiga, partida abandonada etc.);
 * - ranked: quem jogou ao menos uma partida competitiva (os pontos podem chegar a 0 com derrotas).
 * A posição é calculada antes da busca, então buscar não muda a colocação de ninguém.
 */
export function rankPlayers(players: readonly PublicPlayer[], board: Board): LeaderboardEntry[] {
  return players
    .map((player) => ({ player, score: scoreFor(player, board), ...matchesFor(player, board) }))
    .filter((row) => (board === "ranked" ? row.matches > 0 : row.score > 0))
    .sort(
      (a, b) =>
        b.score - a.score || b.wins - a.wins || a.player.robloxUserId - b.player.robloxUserId,
    )
    .map((row, index) => ({
      position: index + 1,
      robloxUserId: row.player.robloxUserId,
      displayName: row.player.displayName,
      username: row.player.username,
      avatarUrl: row.player.avatarUrl,
      score: row.score,
      matches: row.matches,
      wins: row.wins,
      level: levelFromXp(row.player.xp).level,
    }));
}

export function buildLeaderboard(
  players: readonly PublicPlayer[],
  { board, query, page, pageSize }: LeaderboardQuery,
  updatedAt: string,
): LeaderboardPage {
  const ranked = rankPlayers(players, board);
  const needle = normalizeSearch(query);
  const filtered = needle
    ? ranked.filter(
        (entry) =>
          normalizeSearch(entry.displayName).includes(needle) ||
          normalizeSearch(entry.username).includes(needle),
      )
    : ranked;

  const total = filtered.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const safePage = Math.min(Math.max(1, page), totalPages);
  const start = (safePage - 1) * pageSize;

  return {
    board,
    entries: filtered.slice(start, start + pageSize),
    page: safePage,
    pageSize,
    total,
    totalPages,
    query: query.trim(),
    updatedAt,
  };
}
