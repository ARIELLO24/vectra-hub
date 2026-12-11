import { getOverview } from "@/lib/data/queries";
import { formatCompact, formatInt } from "@/lib/format";

function Stat({ label, value, title }: { label: string; value: string; title?: string }) {
  return (
    <div className="flex flex-col gap-2 py-6 sm:py-8 lg:border-l lg:border-line lg:pl-8 lg:first:border-l-0 lg:first:pl-0">
      <p className="eyebrow">{label}</p>
      <p className="text-3xl font-bold tabular-nums sm:text-4xl" title={title}>
        {value}
      </p>
    </div>
  );
}

export async function OverviewStats() {
  // Falha aqui não derruba a home: o resto da página continua útil.
  const overview = await getOverview().catch(() => null);
  if (!overview) {
    return (
      <p role="status" className="col-span-2 py-8 text-sm text-fg-muted lg:col-span-3">
        Não foi possível carregar os números agora. Tente novamente em alguns minutos.
      </p>
    );
  }
  return (
    <>
      <Stat label="Jogadores no ranking" value={formatInt(overview.rankedPlayers)} />
      <Stat
        label="Participações em partidas"
        value={formatCompact(overview.matchParticipations)}
        title={formatInt(overview.matchParticipations)}
      />
      <Stat label="Abates" value={formatCompact(overview.totalKills)} title={formatInt(overview.totalKills)} />
    </>
  );
}

export function OverviewStatsSkeleton() {
  return (
    <>
      {[0, 1, 2].map((i) => (
        <div key={i} className="flex flex-col gap-3 py-8 lg:border-l lg:border-line lg:pl-8 lg:first:border-l-0 lg:first:pl-0">
          <div className="skeleton h-3 w-28" />
          <div className="skeleton h-9 w-20" />
        </div>
      ))}
    </>
  );
}
