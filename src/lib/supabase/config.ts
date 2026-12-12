import { z } from "zod";

/**
 * Configuração pública do Supabase. A chave PUBLICÁVEL pode ir ao navegador por projeto:
 * quem protege os dados é o RLS (supabase/migrations/*_rls.sql), não o sigilo da chave.
 * A chave service_role NUNCA é usada pelo site.
 */
const configSchema = z.object({
  url: z.url({ protocol: /^https?$/ }),
  key: z.string().min(20),
});

export type SupabaseConfig = z.infer<typeof configSchema>;

export function getSupabaseConfig(): SupabaseConfig | null {
  const parsed = configSchema.safeParse({
    url: process.env.NEXT_PUBLIC_SUPABASE_URL,
    key: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  });
  return parsed.success ? parsed.data : null;
}

export function isSupabaseConfigured(): boolean {
  return getSupabaseConfig() !== null;
}
