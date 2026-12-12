import "server-only";
import { getServerEnv } from "@/lib/env";
import { createMockProvider } from "./mock-provider";
import type { VectraDataProvider } from "./provider";
import { createSupabaseProvider } from "./supabase-provider";

/**
 * Escolhe a fonte de dados por VECTRA_DATA_SOURCE:
 * - "mock" (padrão): fixtures de demonstração, sempre rotuladas na interface;
 * - "supabase": dados do jogo sincronizados para o banco (POST /api/sync).
 * Nunca há fallback de uma para a outra: dado fictício e real não se misturam.
 */
export function getDataProvider(): VectraDataProvider {
  const env = getServerEnv();
  return env.VECTRA_DATA_SOURCE === "supabase" ? createSupabaseProvider() : createMockProvider(env.VECTRA_MOCK_SCENARIO);
}

export { DataSourceError } from "./provider";
export type { VectraDataProvider } from "./provider";
