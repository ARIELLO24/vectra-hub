import "server-only";
import { z } from "zod";

/**
 * Variáveis de ambiente do servidor, validadas uma vez.
 * Nenhum segredo é exposto ao cliente: nada aqui usa o prefixo NEXT_PUBLIC_.
 */
const serverEnvSchema = z.object({
  VECTRA_DATA_SOURCE: z.enum(["mock", "opencloud"]).default("mock"),
  VECTRA_MOCK_SCENARIO: z.enum(["normal", "empty", "error"]).default("normal"),
  /** Origem das atualizações: arquivo (src/content/updates.ts) ou tabela public.updates. */
  VECTRA_CONTENT_SOURCE: z.enum(["file", "supabase"]).default("file"),
});

export type ServerEnv = z.infer<typeof serverEnvSchema>;

export function getServerEnv(): ServerEnv {
  const parsed = serverEnvSchema.safeParse({
    VECTRA_DATA_SOURCE: process.env.VECTRA_DATA_SOURCE || undefined,
    VECTRA_MOCK_SCENARIO: process.env.VECTRA_MOCK_SCENARIO || undefined,
    VECTRA_CONTENT_SOURCE: process.env.VECTRA_CONTENT_SOURCE || undefined,
  });
  if (!parsed.success) {
    // Mensagem sem valores: só os nomes das variáveis inválidas.
    const names = parsed.error.issues.map((issue) => issue.path.join(".")).join(", ");
    throw new Error(`Variáveis de ambiente inválidas: ${names}. Veja .env.example.`);
  }
  return parsed.data;
}
