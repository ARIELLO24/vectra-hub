import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { PlayerProfile, PlayerProfileSkeleton } from "@/features/players/components/player-profile";
import { getDataSourceInfo, getPlayer } from "@/lib/data/queries";
import { parseRobloxUserId } from "@/lib/validation/params";

export async function generateMetadata(props: PageProps<"/players/[id]">): Promise<Metadata> {
  const id = parseRobloxUserId((await props.params).id);
  const player = id === null ? null : await getPlayer(id).catch(() => null);
  if (!player) return { title: "Jogador não encontrado", robots: { index: false } };
  return {
    title: `${player.displayName} (@${player.username})`,
    description: `Perfil de ${player.displayName} no VECTRA: nível, estatísticas, ranque e partidas recentes.`,
    // Perfis de demonstração não devem ser indexados.
    robots: getDataSourceInfo().isDemo ? { index: false } : undefined,
  };
}

export default function PlayerPage(props: PageProps<"/players/[id]">) {
  return (
    <div className="container-page pt-10">
      <nav aria-label="Trilha" className="mb-8">
        <Link href="/leaderboard" className="inline-flex min-h-11 items-center font-mono text-xs uppercase tracking-wider text-fg-muted hover:text-fg">
          ← Ranking
        </Link>
      </nav>
      <Suspense fallback={<PlayerProfileSkeleton />}>
        <PlayerContent params={props.params} />
      </Suspense>
    </div>
  );
}

async function PlayerContent({ params }: { params: PageProps<"/players/[id]">["params"] }) {
  const id = parseRobloxUserId((await params).id);
  if (id === null) notFound();
  const player = await getPlayer(id);
  if (!player) notFound();
  return <PlayerProfile player={player} isDemo={getDataSourceInfo().isDemo} />;
}
