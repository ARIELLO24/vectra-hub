import Link from "next/link";
import type { Update } from "@/content/updates";
import { formatDay } from "@/lib/format";

export function UpdateList({ updates }: { updates: Update[] }) {
  if (updates.length === 0) {
    return <p className="py-10 text-fg-muted">Nenhuma atualização publicada ainda.</p>;
  }
  return (
    <ul className="divide-y divide-line">
      {updates.map((update) => (
        <li key={update.slug}>
          <Link
            href={`/updates/${update.slug}`}
            className="group grid gap-2 py-6 transition-colors sm:grid-cols-12 sm:gap-6 hover:bg-surface/60"
          >
            <span className="font-mono text-xs uppercase tracking-wider text-fg-subtle sm:col-span-3 sm:pt-1">
              <time dateTime={update.date}>{formatDay(update.date)}</time>
              <span className="ml-3 text-accent">{update.tag}</span>
            </span>
            <span className="sm:col-span-9">
              <span className="block text-lg font-semibold group-hover:text-accent">{update.title}</span>
              <span className="mt-1 block text-fg-muted">{update.summary}</span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
