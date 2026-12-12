import { listPublishedUpdates } from "@/lib/content/updates";
import { UpdateList } from "./update-list";

/** Lista de atualizações publicadas, com estado de erro próprio (não derruba a página). */
export async function PublishedUpdates({ limit }: { limit?: number }) {
  const updates = await listPublishedUpdates().catch(() => null);
  if (!updates) {
    return (
      <p role="status" className="py-10 text-fg-muted">
        Não foi possível carregar as atualizações agora. Tente novamente em alguns minutos.
      </p>
    );
  }
  return <UpdateList updates={limit ? updates.slice(0, limit) : updates} />;
}

export function UpdateListSkeleton({ rows = 3 }: { rows?: number }) {
  return (
    <div aria-hidden="true" className="divide-y divide-line">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="grid gap-3 py-6 sm:grid-cols-12 sm:gap-6">
          <div className="skeleton h-3 w-32 sm:col-span-3" />
          <div className="flex flex-col gap-2 sm:col-span-9">
            <div className="skeleton h-5 w-2/3" />
            <div className="skeleton h-4 w-full" />
          </div>
        </div>
      ))}
    </div>
  );
}
