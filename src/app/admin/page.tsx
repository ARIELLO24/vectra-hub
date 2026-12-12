import Link from "next/link";
import { Suspense } from "react";
import { SectionHeading } from "@/components/ui/section-heading";
import { signOut, setUpdateStatus } from "@/features/admin/actions";
import { AdminGate } from "@/features/admin/admin-gate";
import { listAllUpdates } from "@/features/admin/data";
import { DeleteButton } from "@/features/admin/delete-button";
import { formatDate } from "@/lib/format";

const OK_MESSAGES: Record<string, string> = {
  salva: "Atualização salva.",
  publicada: "Atualização publicada.",
  despublicada: "Atualização voltou para rascunho.",
  removida: "Atualização removida.",
};

export default function AdminPage(props: PageProps<"/admin">) {
  return (
    <Suspense fallback={<div className="skeleton h-64 w-full" aria-label="Carregando painel" />}>
      <AdminGate>
        <AdminHome searchParams={props.searchParams} />
      </AdminGate>
    </Suspense>
  );
}

async function AdminHome({ searchParams }: { searchParams: PageProps<"/admin">["searchParams"] }) {
  const ok = (await searchParams).ok;
  const message = typeof ok === "string" ? OK_MESSAGES[ok] : undefined;
  const updates = await listAllUpdates();

  return (
    <>
      <SectionHeading
        eyebrow="Conteúdo"
        title="Atualizações"
        as="h1"
        action={
          <div className="flex items-center gap-2">
            <Link
              href="/admin/updates/new"
              className="inline-flex min-h-11 items-center bg-accent px-5 text-sm font-semibold text-accent-ink hover:bg-[#ff9d47]"
            >
              Nova atualização
            </Link>
            <form action={signOut}>
              <button type="submit" className="inline-flex min-h-11 items-center px-3 text-sm text-fg-muted hover:text-fg">
                Sair
              </button>
            </form>
          </div>
        }
      />

      {message ? (
        <p role="status" className="mt-6 border border-line bg-surface px-4 py-3 text-sm">
          {message}
        </p>
      ) : null}

      {updates.length === 0 ? (
        <p className="py-10 text-fg-muted">Nenhuma atualização ainda. Crie a primeira.</p>
      ) : (
        <ul className="mt-4 divide-y divide-line">
          {updates.map((u) => (
            <li key={u.id} className="flex flex-col gap-3 py-5 md:flex-row md:items-center md:justify-between">
              <div className="min-w-0">
                <p className="flex items-center gap-3">
                  <span
                    className={`font-mono text-xs uppercase tracking-wider ${u.status === "published" ? "text-win" : "text-fg-subtle"}`}
                  >
                    {u.status === "published" ? "Publicada" : "Rascunho"}
                  </span>
                  <span className="font-mono text-xs text-fg-subtle">{u.tag}</span>
                </p>
                <p className="mt-1 truncate font-semibold">{u.title}</p>
                <p className="truncate font-mono text-xs text-fg-subtle">
                  /updates/{u.slug} · editada em {formatDate(u.updated_at)}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-1">
                <Link
                  href={`/admin/updates/${u.id}`}
                  className="inline-flex min-h-11 items-center px-2 text-sm font-semibold hover:text-accent"
                >
                  Editar<span className="sr-only"> {u.title}</span>
                </Link>
                <form action={setUpdateStatus}>
                  <input type="hidden" name="id" value={u.id} />
                  <input type="hidden" name="status" value={u.status === "published" ? "draft" : "published"} />
                  <button type="submit" className="inline-flex min-h-11 items-center px-2 text-sm hover:text-accent">
                    {u.status === "published" ? "Despublicar" : "Publicar"}
                    <span className="sr-only"> {u.title}</span>
                  </button>
                </form>
                <DeleteButton id={u.id} title={u.title} />
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
