import "server-only";
import { createSupabasePublicClient } from "@/lib/supabase/server";
import { DataSourceError, type VectraDataProvider } from "./provider";
import { toLeaderboardEntries, toOverview, toPublicPlayer } from "./supabase-mappers";

const PLAYER_COLUMNS =
  "roblox_user_id, display_name, username, avatar_url, xp, first_seen_at, last_seen_at, recent_matches, " +
  "player_stats(board, points, matches, wins, rounds_won, kills, deaths, headshots, shots, hits, damage, weapon_kills), " +
  "ranked_stats(points, peak, matches, wins, losses)";

/**
 * Dados reais, sincronizados do jogo para o banco (POST /api/sync).
 * Lê com o cliente anônimo: o RLS libera só leitura pública. Falhas viram DataSourceError
 * (estado de erro na interface), sem detalhes internos e sem cair no mock.
 */
export function createSupabaseProvider(): VectraDataProvider {
  const db = () => createSupabasePublicClient();

  async function leaderboardPage(board: string, query: string, limit: number, offset: number) {
    const { data, error } = await db().rpc("leaderboard", { p_board: board, p_query: query, p_limit: limit, p_offset: offset });
    if (error) throw new DataSourceError("Falha ao ler o ranking.");
    return toLeaderboardEntries(data ?? []);
  }

  async function overview() {
    const { data, error } = await db().rpc("hub_overview");
    if (error) throw new DataSourceError("Falha ao ler os números gerais.");
    return toOverview(data ?? []);
  }

  return {
    source: { kind: "supabase", isDemo: false },

    async getLeaderboard({ board, query, page, pageSize }) {
      let current = Math.max(1, page);
      let result = await leaderboardPage(board, query, pageSize, (current - 1) * pageSize);
      // Página além do fim: volta para a última existente (mesma regra do mock).
      if (result.entries.length === 0 && current > 1) {
        const probe = await leaderboardPage(board, query, 1, 0);
        current = Math.max(1, Math.ceil(probe.total / pageSize));
        result = probe.total > 0 ? await leaderboardPage(board, query, pageSize, (current - 1) * pageSize) : probe;
      }
      const { updatedAt } = await overview();
      return {
        board,
        entries: result.entries,
        page: current,
        pageSize,
        total: result.total,
        totalPages: Math.max(1, Math.ceil(result.total / pageSize)),
        query: query.trim(),
        updatedAt,
      };
    },

    async getPlayer(robloxUserId) {
      const { data, error } = await db().from("players").select(PLAYER_COLUMNS).eq("roblox_user_id", robloxUserId).maybeSingle();
      if (error) throw new DataSourceError("Falha ao ler o perfil.");
      return data ? toPublicPlayer(data) : null;
    },

    getOverview: overview,
  };
}
