import "server-only";
import { createClient } from "@supabase/supabase-js";
import type { SyncPlayerPayload } from "@/lib/roblox/profile";
import type { SyncStore, SyncSummary } from "./run-sync";

/**
 * Gravação com service_role (ignora RLS). Usada SÓ pela rota de sincronização, no servidor.
 * A função SQL sync_upsert_players só aceita service_role (testado em tests/db/sync.test.ts).
 */
export function createSupabaseSyncStore(url: string, serviceRoleKey: string): SyncStore {
  const client = createClient(url, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });

  return {
    async upsertPlayers(players: SyncPlayerPayload[]) {
      const { data, error } = await client.rpc("sync_upsert_players", { payload: players });
      if (error) throw new Error("Falha ao gravar o lote no banco.");
      return typeof data === "number" ? data : players.length;
    },

    async recordRun(run: SyncSummary) {
      await client.from("sync_runs").insert({
        started_at: run.startedAt,
        finished_at: run.finishedAt,
        status: run.status,
        listed: run.listed,
        synced: run.synced,
        skipped: run.skipped,
        failed: run.failed,
        message: run.message?.slice(0, 500) ?? null,
      });
    },
  };
}
