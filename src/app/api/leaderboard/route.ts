import type { NextRequest } from "next/server";
import { getDataSourceInfo, getLeaderboard } from "@/lib/data/queries";
import { LEADERBOARD_PAGE_SIZE, parseLeaderboardParams } from "@/lib/validation/params";

/**
 * GET /api/leaderboard?board=bots|pvp|ranked&q=&page=  (sem board: DEFAULT_BOARD)
 * API pública de leitura. Parâmetros inválidos caem no padrão (mesma regra da página).
 * Só expõe campos de LeaderboardEntry (sem dados privados do perfil).
 */
export async function GET(request: NextRequest) {
  const params = parseLeaderboardParams(Object.fromEntries(request.nextUrl.searchParams));
  try {
    const data = await getLeaderboard({
      board: params.board,
      query: params.q,
      page: params.page,
      pageSize: LEADERBOARD_PAGE_SIZE,
    });
    return Response.json(
      { source: getDataSourceInfo(), data },
      { headers: { "Cache-Control": "public, max-age=60, stale-while-revalidate=120" } },
    );
  } catch {
    // Sem detalhes internos na resposta.
    return Response.json({ error: "unavailable" }, { status: 503 });
  }
}
