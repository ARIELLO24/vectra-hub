import "server-only";
import { z } from "zod";

/**
 * Configuração da sincronização. Tudo só no servidor (nenhuma variável NEXT_PUBLIC_):
 * - ROBLOX_OPEN_CLOUD_API_KEY: chave SÓ LEITURA (data store + ordered data store), criada pelo proprietário.
 * - SUPABASE_SERVICE_ROLE_KEY: usada só por esta rota para chamar sync_upsert_players.
 * - SYNC_SECRET: segredo exigido no cabeçalho Authorization do POST /api/sync.
 */
const syncConfigSchema = z.object({
  apiKey: z.string().min(20),
  universeId: z.string().regex(/^\d+$/),
  supabaseUrl: z.url({ protocol: /^https?$/ }),
  serviceRoleKey: z.string().min(20),
  secret: z.string().min(32),
  topPerBoard: z.coerce.number().int().min(1).max(1000),
  maxRequestsPerMinute: z.coerce.number().int().min(10).max(600),
});

export type SyncConfig = z.infer<typeof syncConfigSchema>;

export function getSyncConfig(): SyncConfig | null {
  const parsed = syncConfigSchema.safeParse({
    apiKey: process.env.ROBLOX_OPEN_CLOUD_API_KEY,
    universeId: process.env.ROBLOX_UNIVERSE_ID || "10777901150",
    supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL,
    serviceRoleKey: process.env.SUPABASE_SERVICE_ROLE_KEY,
    secret: process.env.SYNC_SECRET,
    topPerBoard: process.env.SYNC_TOP_PER_BOARD || 50,
    maxRequestsPerMinute: process.env.SYNC_MAX_REQUESTS_PER_MINUTE || 120,
  });
  return parsed.success ? parsed.data : null;
}
