// Orquestra a sincronização jogo → banco. Sem dependência de framework: os clientes são injetados
// (testado em tests/unit/sync.test.ts com Open Cloud e banco falsos).
//
// Fluxo: top N dos rankings PvP e Bots (OrderedDataStores) → IDs únicos → perfil de cada um
// (PlayerProfiles_v1) + nome (Users) → payload público validado → gravação idempotente em lotes.
// Limitação aceita pelo proprietário: o Competitivo não tem ranking ordenado no jogo; ele cobre só
// os jogadores encontrados nos rankings PvP/Bots.

import type { OpenCloudClient } from "@/lib/roblox/open-cloud";
import { profileToPayload, userIdFromKey, type SyncPlayerPayload } from "@/lib/roblox/profile";

export const GAME_STORES = {
  profiles: "PlayerProfiles_v1",
  rankPvp: "RankPvP_v1",
  rankBots: "RankBots_v1",
} as const;

export interface SyncStore {
  upsertPlayers(players: SyncPlayerPayload[]): Promise<number>;
  recordRun(run: SyncSummary): Promise<void>;
}

export interface SyncSummary {
  startedAt: string;
  finishedAt: string;
  status: "ok" | "partial" | "failed";
  /** Entradas lidas dos rankings (com repetição). */
  listed: number;
  /** Jogadores únicos encontrados. */
  unique: number;
  synced: number;
  /** Sem perfil, perfil irreconhecível ou chave inválida. */
  skipped: number;
  failed: number;
  message: string | null;
}

export interface RunSyncOptions {
  openCloud: Pick<OpenCloudClient, "listOrderedEntries" | "getEntry" | "getUser">;
  store: SyncStore;
  /** Quantos jogadores ler do topo de CADA ranking (padrão 200). */
  topPerBoard?: number;
  batchSize?: number;
  now?: () => Date;
}

export async function runSync({ openCloud, store, topPerBoard = 200, batchSize = 50, now = () => new Date() }: RunSyncOptions): Promise<SyncSummary> {
  const startedAt = now().toISOString();
  let listed = 0;
  let skipped = 0;
  let failed = 0;
  let synced = 0;
  const ids: number[] = [];
  const seen = new Set<number>();

  const finish = async (status: SyncSummary["status"], message: string | null): Promise<SyncSummary> => {
    const summary: SyncSummary = {
      startedAt,
      finishedAt: now().toISOString(),
      status,
      listed,
      unique: ids.length,
      synced,
      skipped,
      failed,
      message,
    };
    await store.recordRun(summary).catch(() => undefined); // o registro não pode derrubar o resultado
    return summary;
  };

  // 1. Rankings. Sem eles não há o que sincronizar: falha a execução inteira.
  try {
    for (const board of [GAME_STORES.rankPvp, GAME_STORES.rankBots]) {
      const entries = await openCloud.listOrderedEntries(board, { scope: "global", limit: topPerBoard });
      listed += entries.length;
      for (const entry of entries) {
        const id = userIdFromKey(entry.id);
        if (id === null) {
          skipped += 1;
          continue;
        }
        if (!seen.has(id)) {
          seen.add(id);
          ids.push(id);
        }
      }
    }
  } catch (error) {
    return finish("failed", `Falha ao ler os rankings: ${safeMessage(error)}`);
  }

  // 2. Perfis + nomes. Falha de um jogador não interrompe os outros.
  let batch: SyncPlayerPayload[] = [];
  const flush = async () => {
    if (batch.length === 0) return;
    try {
      synced += await store.upsertPlayers(batch);
    } catch {
      failed += batch.length;
    }
    batch = [];
  };

  for (const id of ids) {
    try {
      const entry = await openCloud.getEntry(GAME_STORES.profiles, `u_${id}`);
      if (!entry) {
        skipped += 1;
        continue;
      }
      const user = await openCloud.getUser(id);
      if (!user) {
        skipped += 1;
        continue;
      }
      const payload = profileToPayload(entry.value, {
        robloxUserId: id,
        username: user.name,
        displayName: user.displayName,
        revisionId: entry.revisionId,
      });
      if (!payload) {
        skipped += 1;
        continue;
      }
      batch.push(payload);
      if (batch.length >= batchSize) await flush();
    } catch {
      failed += 1;
    }
  }
  await flush();

  const status = failed === 0 ? "ok" : synced > 0 ? "partial" : "failed";
  return finish(status, failed > 0 ? `${failed} jogador(es) falharam; os demais foram gravados.` : null);
}

/** Mensagem segura para log/resposta (sem stack, sem dados de requisição). */
function safeMessage(error: unknown): string {
  if (error instanceof Error && error.name === "OpenCloudError") return error.message;
  return "erro inesperado";
}
