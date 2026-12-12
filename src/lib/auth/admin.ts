import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { resolveAdminState, type AdminState } from "./admin-state";

export class AdminAuthorizationError extends Error {
  constructor() {
    super("Acesso negado.");
    this.name = "AdminAuthorizationError";
  }
}

async function readAdminState(): Promise<{ state: AdminState; supabase: SupabaseClient | null }> {
  if (!isSupabaseConfigured()) return { state: resolveAdminState({ configured: false, claims: null, hasAdminRole: false }), supabase: null };

  const supabase = await createSupabaseServerClient();
  // getClaims() verifica o token; getSession() não deve ser usado para autorizar no servidor.
  const { data, error } = await supabase.auth.getClaims();
  const claims = error || !data?.claims ? null : data.claims;

  let hasAdminRole = false;
  if (claims?.sub) {
    // RLS: o usuário só enxerga a própria linha em admin_roles.
    const { data: role, error: roleError } = await supabase
      .from("admin_roles")
      .select("role")
      .eq("user_id", claims.sub)
      .maybeSingle();
    hasAdminRole = !roleError && role?.role === "admin";
  }
  return { state: resolveAdminState({ configured: true, claims, hasAdminRole }), supabase };
}

/** Estado de acesso para as páginas do /admin (decidir o que mostrar). */
export async function getAdminState(): Promise<AdminState> {
  return (await readAdminState()).state;
}

/**
 * Barreira das Server Actions: confere tudo de novo no servidor a cada chamada.
 * Mesmo passando por aqui, o banco ainda aplica o RLS (defesa em profundidade).
 */
export async function requireAdmin(): Promise<{ supabase: SupabaseClient; userId: string }> {
  const { state, supabase } = await readAdminState();
  if (state.kind !== "admin" || !supabase) throw new AdminAuthorizationError();
  return { supabase, userId: state.userId };
}
