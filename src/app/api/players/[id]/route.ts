import { getDataSourceInfo, getPlayer } from "@/lib/data/queries";
import { parseRobloxUserId } from "@/lib/validation/params";

/** GET /api/players/:id — perfil público (só campos de PublicPlayer). */
export async function GET(_request: Request, ctx: RouteContext<"/api/players/[id]">) {
  const id = parseRobloxUserId((await ctx.params).id);
  if (id === null) return Response.json({ error: "invalid_id" }, { status: 400 });
  try {
    const player = await getPlayer(id);
    if (!player) return Response.json({ error: "not_found" }, { status: 404 });
    return Response.json(
      { source: getDataSourceInfo(), data: player },
      { headers: { "Cache-Control": "public, max-age=60, stale-while-revalidate=120" } },
    );
  } catch {
    return Response.json({ error: "unavailable" }, { status: 503 });
  }
}
