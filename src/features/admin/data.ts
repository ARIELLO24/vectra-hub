import "server-only";
import { requireAdmin } from "@/lib/auth/admin";
import { updateRowSchema, uuidSchema, type UpdateRow } from "@/lib/validation/update";

const COLUMNS = "id, slug, title, summary, body, tag, status, published_at, updated_at";

/** Todas as atualizações (rascunhos inclusive). Só admin: requireAdmin() + RLS no banco. */
export async function listAllUpdates(): Promise<UpdateRow[]> {
  const { supabase } = await requireAdmin();
  const { data, error } = await supabase
    .from("updates")
    .select(COLUMNS)
    .order("updated_at", { ascending: false })
    .limit(500);
  if (error) throw new Error("Falha ao listar atualizações.");
  return data.map((row) => updateRowSchema.parse(row));
}

export async function getUpdateForEdit(id: string): Promise<UpdateRow | null> {
  const parsedId = uuidSchema.safeParse(id);
  if (!parsedId.success) return null;
  const { supabase } = await requireAdmin();
  const { data, error } = await supabase.from("updates").select(COLUMNS).eq("id", parsedId.data).maybeSingle();
  if (error) throw new Error("Falha ao carregar a atualização.");
  return data ? updateRowSchema.parse(data) : null;
}
