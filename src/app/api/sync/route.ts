import { revalidateTag } from "next/cache";
import { PLAYERS_CACHE_TAG } from "@/lib/data/queries";
import { createOpenCloudClient } from "@/lib/roblox/open-cloud";
import { isAuthorizedSyncRequest } from "@/lib/sync/auth";
import { getSyncConfig } from "@/lib/sync/config";
import { runSync } from "@/lib/sync/run-sync";
import { createSupabaseSyncStore } from "@/lib/sync/supabase-store";

// Pode levar alguns minutos (o ritmo é baixo para não competir com os servidores do jogo).
// 300 s é o máximo do plano Hobby da Vercel (Fluid compute).
export const maxDuration = 300;

let running = false;

/**
 * Sincroniza rankings e perfis do jogo para o banco.
 * - POST: disparo manual, com "Authorization: Bearer <SYNC_SECRET>".
 * - GET: Vercel Cron (vercel.json), que envia "Authorization: Bearer <CRON_SECRET>".
 * Respostas não incluem chaves, IDs de jogadores nem mensagens internas.
 */
async function handle(request: Request, secret: string | undefined) {
  const config = getSyncConfig();
  if (!config || !secret) return Response.json({ error: "not_configured" }, { status: 503 });

  if (!isAuthorizedSyncRequest(request.headers.get("authorization"), secret)) {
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

export async function POST(request: Request) {
  return handle(request, getSyncConfig()?.secret);
}

export async function GET(request: Request) {
  // Só o agendador usa GET; sem CRON_SECRET configurado, a rota fica fechada.
  const cronSecret = process.env.CRON_SECRET;
  return handle(request, cronSecret && cronSecret.length >= 16 ? cronSecret : undefined);
}
