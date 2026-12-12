// Regras de acesso ao /admin, sem dependência de framework (testáveis em tests/unit/auth.test.ts).

export type AdminState =
  | { kind: "not-configured" }
  | { kind: "anonymous" }
  | { kind: "forbidden"; email: string | null }
  | { kind: "admin"; userId: string; email: string | null };

export interface AdminStateInput {
  configured: boolean;
  /** Claims verificadas por getClaims(); null sem sessão válida. */
  claims: { sub?: unknown; email?: unknown } | null;
  /** true só se a consulta a admin_roles (com RLS) devolveu a linha do próprio usuário. */
  hasAdminRole: boolean;
}

export function resolveAdminState({ configured, claims, hasAdminRole }: AdminStateInput): AdminState {
  if (!configured) return { kind: "not-configured" };
  const userId = typeof claims?.sub === "string" && claims.sub.length > 0 ? claims.sub : null;
  if (!userId) return { kind: "anonymous" };
  const email = typeof claims?.email === "string" ? claims.email : null;
  return hasAdminRole ? { kind: "admin", userId, email } : { kind: "forbidden", email };
}

/**
 * Destino depois do login: só caminhos internos do /admin.
 * Bloqueia redirecionamento aberto ("//evil.com", "https://...", "/\\evil.com", "/admin@evil").
 */
export function safeAdminRedirect(next: string | null | undefined): string {
  if (!next) return "/admin";
  if (!/^\/admin(\/[a-z0-9\-/]*)?$/.test(next)) return "/admin";
  if (next.includes("//")) return "/admin";
  return next;
}
