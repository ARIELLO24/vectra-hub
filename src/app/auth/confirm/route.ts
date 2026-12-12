import { redirect } from "next/navigation";
import type { NextRequest } from "next/server";
import { safeAdminRedirect } from "@/lib/auth/admin-state";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createSupabaseServerClient } from "@/lib/supabase/server";

/**
 * Destino do link mágico. Aceita os dois formatos do Supabase:
 * 1. `?code=...`: e-mail PADRÃO do Supabase (fluxo PKCE). O link passa por /auth/v1/verify e volta
 *    para cá com um código, trocado pela sessão com exchangeCodeForSession. É o caso do plano gratuito,
 *    em que os modelos de e-mail não podem ser editados sem SMTP próprio.
 * 2. `?token_hash=...&type=email`: template personalizado (exige SMTP próprio), validado com verifyOtp.
 * Em qualquer falha, volta para o login com aviso; nunca redireciona para fora do /admin.
 */
export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const code = params.get("code");
  const tokenHash = params.get("token_hash");
  const type = params.get("type");
  const next = safeAdminRedirect(params.get("next"));
  const fail = "/admin/login?error=link";

  if (!isSupabaseConfigured()) redirect(fail);

  if (code && code.length <= 512) {
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (error) redirect(fail);
    redirect(next);
  }

  if (tokenHash && tokenHash.length <= 512 && type === "email") {
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type: "email" });
    if (error) redirect(fail);
    redirect(next);
  }

  redirect(fail);
}
