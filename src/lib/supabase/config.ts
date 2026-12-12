import { z } from "zod";

/**
 * Configuração do Supabase, lida NO SERVIDOR e EM TEMPO DE EXECUÇÃO (sem prefixo NEXT_PUBLIC_).
 * O site só fala com o Supabase no servidor (Server Components, Server Actions, Route Handlers, proxy),
 * então nada disso precisa ir para o navegador nem ficar "congelado" no build.
 *
 * A chave PUBLICÁVEL não é segredo por projeto (quem protege os dados é o RLS); a service_role
 * NUNCA é usada aqui (só na sincronização, src/lib/sync/config.ts).
 */
const configSchema = z.object({
  url: z.url({ protocol: /^https?$/ }),
  key: z.string().min(20),
});

export type SupabaseConfig = z.infer<typeof configSchema>;

export function getSupabaseConfig(): SupabaseConfig | null {
  const parsed = configSchema.safeParse({
    url: process.env.SUPABASE_URL || undefined,
    key: process.env.SUPABASE_PUBLISHABLE_KEY || undefined,
  });
  return parsed.success ? parsed.data : null;
}

export function isSupabaseConfigured(): boolean {
  return getSupabaseConfig() !== null;
}
