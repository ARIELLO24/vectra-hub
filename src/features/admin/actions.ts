"use server";

import { updateTag } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth/admin";
import { UPDATES_CACHE_TAG } from "@/lib/content/updates";
import { createRateLimiter } from "@/lib/rate-limit";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { parseUpdateForm, uuidSchema, type UpdateFormValues } from "@/lib/validation/update";

// ---------------------------------------------------------------------------
// Login por link no e-mail
// ---------------------------------------------------------------------------

export type LoginState = { status: "idle" } | { status: "sent" } | { status: "error"; message: string };

// 5 pedidos por IP e 3 por e-mail a cada 15 min (por instância; ver src/lib/rate-limit.ts).
const loginByIp = createRateLimiter({ limit: 5, windowMs: 15 * 60_000 });
const loginByEmail = createRateLimiter({ limit: 3, windowMs: 15 * 60_000 });

function siteUrl(): string {
  // Nunca derivar do cabeçalho Host (pode ser forjado). O Supabase ainda confere a allowlist de redirect.
  return (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, "");
}

export async function sendMagicLink(_prev: LoginState, formData: FormData): Promise<LoginState> {
  if (!isSupabaseConfigured()) return { status: "error", message: "O painel ainda não foi configurado." };

  const email = z.email().max(254).safeParse(String(formData.get("email") ?? "").trim().toLowerCase());
  if (!email.success) return { status: "error", message: "Informe um e-mail válido." };

  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0]?.trim() || "desconhecido";
  if (!loginByIp.check(`ip:${ip}`) || !loginByEmail.check(`email:${email.data}`)) {
    return { status: "error", message: "Muitas tentativas. Aguarde alguns minutos e tente de novo." };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.signInWithOtp({
    email: email.data,
    // shouldCreateUser: false — o login não cria contas; só quem já existe recebe o link.
    // Sem query string: precisa bater exatamente com a Redirect URL liberada no painel do Supabase.
    options: { shouldCreateUser: false, emailRedirectTo: `${siteUrl()}/auth/confirm` },
  });
  if (error) console.warn("[admin] signInWithOtp falhou:", error.status ?? "sem status"); // sem e-mail no log

  // Resposta igual com ou sem conta: não revela quais e-mails existem.
  return { status: "sent" };
}

export async function signOut(): Promise<void> {
  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    await supabase.auth.signOut();
  }
  redirect("/admin/login");
}

// ---------------------------------------------------------------------------
// Atualizações
// ---------------------------------------------------------------------------

export type UpdateFormState =
  | { status: "idle" }
  | {
      status: "error";
      message: string;
      fieldErrors?: Partial<Record<keyof UpdateFormValues, string[]>>;
      values?: Partial<Record<keyof UpdateFormValues, string>>;
    };

const NO_ACCESS: UpdateFormState = {
  status: "error",
  message: "Sua sessão expirou ou você não tem permissão. Entre de novo.",
};

function formValues(formData: FormData): Partial<Record<keyof UpdateFormValues, string>> {
  const pick = (k: string) => String(formData.get(k) ?? "").slice(0, 25_000);
  return { slug: pick("slug"), title: pick("title"), summary: pick("summary"), body: pick("body"), tag: pick("tag") };
}

export async function saveUpdate(_prev: UpdateFormState, formData: FormData): Promise<UpdateFormState> {
  let admin;
  try {
    admin = await requireAdmin();
  } catch {
    return NO_ACCESS;
  }

  const rawId = formData.get("id");
  const id = rawId ? uuidSchema.safeParse(rawId) : null;
  if (id && !id.success) return { status: "error", message: "Atualização inválida." };

  const parsed = parseUpdateForm(formData);
  if (!parsed.success) {
    return {
      status: "error",
      message: "Confira os campos destacados.",
      fieldErrors: z.flattenError(parsed.error).fieldErrors,
      values: formValues(formData),
    };
  }

  const result = id
    ? await admin.supabase.from("updates").update(parsed.data).eq("id", id.data).select("id").maybeSingle()
    : await admin.supabase
        .from("updates")
        .insert({ ...parsed.data, created_by: admin.userId })
        .select("id")
        .single();

  if (result.error?.code === "23505") {
    return {
      status: "error",
      message: "Confira os campos destacados.",
      fieldErrors: { slug: ["Já existe uma atualização com esse slug."] },
      values: formValues(formData),
    };
  }
  if (result.error || !result.data) {
    return { status: "error", message: "Não foi possível salvar. Tente de novo.", values: formValues(formData) };
  }

  updateTag(UPDATES_CACHE_TAG);
  redirect("/admin?ok=salva");
}

const statusSchema = z.object({ id: uuidSchema, status: z.enum(["draft", "published"]) });

export async function setUpdateStatus(formData: FormData): Promise<void> {
  const { supabase } = await requireAdmin();
  const input = statusSchema.parse({ id: formData.get("id"), status: formData.get("status") });
  const { error } = await supabase
    .from("updates")
    .update({ status: input.status, published_at: input.status === "published" ? new Date().toISOString() : null })
    .eq("id", input.id);
  if (error) throw new Error("Falha ao mudar o estado da atualização.");
  updateTag(UPDATES_CACHE_TAG);
  redirect(`/admin?ok=${input.status === "published" ? "publicada" : "despublicada"}`);
}

export async function deleteUpdate(formData: FormData): Promise<void> {
  const { supabase } = await requireAdmin();
  const id = uuidSchema.parse(formData.get("id"));
  const { error } = await supabase.from("updates").delete().eq("id", id);
  if (error) throw new Error("Falha ao remover a atualização.");
  updateTag(UPDATES_CACHE_TAG);
  redirect("/admin?ok=removida");
}
