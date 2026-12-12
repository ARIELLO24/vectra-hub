import { revalidateTag } from "next/cache";
import { createOpenCloudClient } from "@/lib/roblox/open-cloud";
import { isAuthorizedSyncRequest } from "@/lib/sync/auth";
import { getSyncConfig } from "@/lib/sync/config";
import { runSync } from "@/lib/sync/run-sync";
import { createSupabaseSyncStore } from "@/lib/sync/supabase-store";
import { PLAYERS_CACHE_TAG } from "@/lib/data/queries";

// Pode levar alguns minutos (o ritmo é baixo para não competir com os servidores do jogo).
export const maxDuration = 300;

let running = false;

/**
 * POST /api/sync — sincroniza rankings e perfis do jogo para o banco.
 * Exige "Authorization: Bearer <SYNC_SECRET>". Feito para ser chamado por um agendador.
 * Respostas não incluem chaves, IDs de jogadores nem mensagens internas.
 */
export async function POST(request: Request) {
  const config = getSyncConfig();
  if (!config) return Response.json({ error: "not_configured" }, { status: 503 });

  if (!isAuthorizedSyncRequest(request.headers.get("authorization"), config.secret)) {
    return Response.json({ error: "unauthorized" }, { status: 401 });
  }
  // Evita duas execuções ao mesmo tempo nesta instância (a gravação é idempotente de qualquer forma).
  if (running) return Response.json({ error: "already_running" }, { status: 409 });

  running = true;
  try {
    const summary = await runSync({
      openCloud: createOpenCloudClient({
        apiKey: config.apiKey,
        universeId: config.universeId,
        maxRequestsPerMinute: config.maxRequestsPerMinute,
      }),
      store: createSupabaseSyncStore(config.supabaseUrl, config.serviceRoleKey),
      topPerBoard: config.topPerBoard,
    });
    // Route Handler: revalidateTag (updateTag só existe em Server Actions). "max" = stale-while-revalidate.
    if (summary.synced > 0) revalidateTag(PLAYERS_CACHE_TAG, "max");
    return Response.json(summary, { status: summary.status === "failed" ? 502 : 200 });
  } finally {
    running = false;
  }
}
