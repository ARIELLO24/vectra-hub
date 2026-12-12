import { z } from "zod";
import { UPDATE_TAGS, type Update } from "@/content/updates";

// Mesmos limites das restrições SQL de public.updates (supabase/migrations/*_initial_schema.sql).
export const UPDATE_LIMITS = { slug: 80, titleMin: 3, title: 120, summaryMin: 10, summary: 280, body: 20_000 } as const;

const trimmed = (min: number, max: number, label: string) =>
  z
    .string({ error: `${label} é obrigatório.` })
    .trim()
    .min(min, `${label} precisa de pelo menos ${min} caracteres.`)
    .max(max, `${label} pode ter no máximo ${max} caracteres.`);

/** Formulário do /admin (criar/editar). Entrada não confiável: tudo é validado no servidor. */
export const updateFormSchema = z.object({
  slug: z
    .string({ error: "Slug é obrigatório." })
    .trim()
    .toLowerCase()
    .max(UPDATE_LIMITS.slug, `Slug pode ter no máximo ${UPDATE_LIMITS.slug} caracteres.`)
    .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "Use só letras minúsculas, números e hífens (ex.: novo-mapa)."),
  title: trimmed(UPDATE_LIMITS.titleMin, UPDATE_LIMITS.title, "Título"),
  summary: trimmed(UPDATE_LIMITS.summaryMin, UPDATE_LIMITS.summary, "Resumo"),
  body: trimmed(1, UPDATE_LIMITS.body, "Texto"),
  tag: z.enum(UPDATE_TAGS, { error: "Escolha uma categoria." }),
});

export type UpdateFormValues = z.infer<typeof updateFormSchema>;

export function parseUpdateForm(formData: FormData) {
  return updateFormSchema.safeParse({
    slug: formData.get("slug"),
    title: formData.get("title"),
    summary: formData.get("summary"),
    body: formData.get("body"),
    tag: formData.get("tag"),
  });
}

export const uuidSchema = z.uuid();

/** Linha de public.updates como chega do Supabase (validada antes de usar). */
export const updateRowSchema = z.object({
  id: z.uuid(),
  slug: z.string(),
  title: z.string(),
  summary: z.string(),
  body: z.string(),
  tag: z.enum(UPDATE_TAGS),
  status: z.enum(["draft", "published"]),
  published_at: z.string().nullable(),
  updated_at: z.string(),
});

export type UpdateRow = z.infer<typeof updateRowSchema>;

/** Corpo em texto puro: parágrafos separados por linha em branco. */
export function splitParagraphs(body: string): string[] {
  return body
    .replace(/\r\n/g, "\n")
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);
}

export function rowToUpdate(row: UpdateRow): Update {
  return {
    slug: row.slug,
    title: row.title,
    summary: row.summary,
    tag: row.tag,
    body: splitParagraphs(row.body),
    date: (row.published_at ?? row.updated_at).slice(0, 10),
    published: row.status === "published",
  };
}
