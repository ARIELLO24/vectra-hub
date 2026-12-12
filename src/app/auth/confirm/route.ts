import { redirect } from "next/navigation";
import type { NextRequest } from "next/server";
import { safeAdminRedirect } from "@/lib/auth/admin-state";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createSupabaseServerClient } from "@/lib/supabase/server";

/**
 * Destino do link mágico (fluxo PKCE com token_hash, conforme a documentação do Supabase).
 * Template do e-mail: {{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=email&next=/admin
 */
export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const tokenHash = params.get("token_hash");
  const type = params.get("type");
  const next = safeAdminRedirect(params.get("next"));

  if (!isSupabaseConfigured() || !tokenHash || type !== "email" || tokenHash.length > 512) {
    redirect("/admin/login?error=link");
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type: "email" });
  if (error) redirect("/admin/login?error=link");

  redirect(next);
}
