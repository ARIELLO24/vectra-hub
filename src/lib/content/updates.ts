import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { getFileUpdates, type Update } from "@/content/updates";
import { getServerEnv } from "@/lib/env";
import { createSupabasePublicClient } from "@/lib/supabase/server";
import { rowToUpdate, updateRowSchema } from "@/lib/validation/update";

export const UPDATES_CACHE_TAG = "updates";

const COLUMNS = "id, slug, title, summary, body, tag, status, published_at, updated_at";

/**
 * Atualizações publicadas, da mais nova para a mais antiga.
 * Fonte por VECTRA_CONTENT_SOURCE: "file" (padrão) ou "supabase".
 * Com "supabase", falhas sobem como erro (estado de erro na página); nunca caem no arquivo em silêncio.
 * O /admin invalida o cache com updateTag("updates") ao publicar/editar.
 */
export async function listPublishedUpdates(): Promise<Update[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag(UPDATES_CACHE_TAG);

  if (getServerEnv().VECTRA_CONTENT_SOURCE === "file") return getFileUpdates();

  // Cliente anônimo: o RLS só devolve linhas publicadas.
  const { data, error } = await createSupabasePublicClient()
    .from("updates")
    .select(COLUMNS)
    .eq("status", "published")
    .order("published_at", { ascending: false })
    .order("slug", { ascending: true })
    .limit(200);
  if (error) throw new Error("Falha ao ler atualizações do banco.");
  return data.map((row) => rowToUpdate(updateRowSchema.parse(row)));
}

export async function findPublishedUpdate(slug: string): Promise<Update | null> {
  return (await listPublishedUpdates()).find((u) => u.slug === slug) ?? null;
}
