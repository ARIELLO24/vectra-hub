import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { findPublishedUpdate, listPublishedUpdates } from "@/lib/content/updates";
import { formatDay } from "@/lib/format";

// Atualizações publicadas no momento do build são pré-renderizadas; novas (publicadas no /admin)
// renderizam na primeira visita. Com Cache Components a lista não pode ser vazia: sem nenhuma
// publicada, usa um placeholder que cai no notFound() (padrão da documentação do Next).
const PLACEHOLDER_SLUG = "__placeholder__";

export async function generateStaticParams() {
  const updates = await listPublishedUpdates().catch(() => []);
  return updates.length > 0 ? updates.map((u) => ({ slug: u.slug })) : [{ slug: PLACEHOLDER_SLUG }];
}

export async function generateMetadata(props: PageProps<"/updates/[slug]">): Promise<Metadata> {
  const update = await findPublishedUpdate((await props.params).slug);
  if (!update) return { title: "Atualização não encontrada", robots: { index: false } };
  return { title: update.title, description: update.summary };
}

export default async function UpdatePage(props: PageProps<"/updates/[slug]">) {
  const update = await findPublishedUpdate((await props.params).slug);
  if (!update) notFound();

  return (
    <article className="container-page pt-10" aria-labelledby="update-title">
      <nav aria-label="Trilha" className="mb-8">
        <Link
          href="/updates"
          className="inline-flex min-h-11 items-center font-mono text-xs uppercase tracking-wider text-fg-muted hover:text-fg"
        >
          ← Atualizações
        </Link>
      </nav>
      <div className="grid gap-8 lg:grid-cols-12">
        <header className="lg:col-span-4">
          <p className="eyebrow">
            <time dateTime={update.date}>{formatDay(update.date)}</time>
            <span className="ml-3 text-accent">{update.tag}</span>
          </p>
        </header>
        <div className="lg:col-span-8">
          <h1 id="update-title" className="text-4xl font-black uppercase leading-tight tracking-tight sm:text-5xl">
            {update.title}
          </h1>
          <p className="mt-6 text-xl text-fg-muted">{update.summary}</p>
          <div className="mt-10 flex max-w-prose flex-col gap-5 border-t border-line pt-10 text-lg leading-relaxed">
            {update.body.map((paragraph) => (
              <p key={paragraph}>{paragraph}</p>
            ))}
          </div>
        </div>
      </div>
    </article>
  );
}
