import "server-only";
import { createServerClient } from "@supabase/ssr";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { getSupabaseConfig } from "./config";

export class SupabaseNotConfiguredError extends Error {
  constructor() {
    super("Supabase não configurado (NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY).");
    this.name = "SupabaseNotConfiguredError";
  }
}

/**
 * Cliente com a sessão do usuário (cookies). Use em Server Components, Server Actions e Route Handlers
 * que dependem de quem está logado. Em Server Components o setAll falha (não dá para gravar cookie
 * durante a renderização); isso é esperado: o proxy.ts renova a sessão antes.
 */
export async function createSupabaseServerClient(): Promise<SupabaseClient> {
  const config = getSupabaseConfig();
  if (!config) throw new SupabaseNotConfiguredError();
  const cookieStore = await cookies();
  return createServerClient(config.url, config.key, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          for (const { name, value, options } of cookiesToSet) cookieStore.set(name, value, options);
        } catch {
          // Chamado a partir de um Server Component: ignorado (o proxy renova a sessão).
        }
      },
    },
  });
}

/**
 * Cliente anônimo, sem cookies e sem sessão: só enxerga o que o RLS libera para "anon".
 * Seguro para leituras públicas com "use cache" (o resultado não depende de quem pede).
 */
export function createSupabasePublicClient(): SupabaseClient {
  const config = getSupabaseConfig();
  if (!config) throw new SupabaseNotConfiguredError();
  return createClient(config.url, config.key, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}
