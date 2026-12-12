import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { SectionHeading } from "@/components/ui/section-heading";
import { StateMessage } from "@/components/ui/state-message";
import { BOARD_META, leaderboardHref } from "@/features/leaderboard/board-meta";
import { BoardTabs } from "@/features/leaderboard/components/board-tabs";
import { LeaderboardSkeleton, LeaderboardTable } from "@/features/leaderboard/components/leaderboard-table";
import { Pagination } from "@/features/leaderboard/components/pagination";
import { SearchForm } from "@/features/leaderboard/components/search-form";
import { getDataSourceInfo, getLeaderboard } from "@/lib/data/queries";
import { formatDate, formatInt } from "@/lib/format";
import { LEADERBOARD_PAGE_SIZE, parseLeaderboardParams } from "@/lib/validation/params";

export const metadata: Metadata = {
  title: "Ranking",
  description: "Ranking do VECTRA: PvP, contra bots e Competitivo, com busca por jogador.",
};

export default function LeaderboardPage(props: PageProps<"/leaderboard">) {
  return (
    <div className="container-page pt-14">
      <SectionHeading eyebrow="Ranking geral" title="Ranking" as="h1">
        Estatísticas acumuladas, que não zeram por temporada, como no jogo. Classificação calculada no servidor,
        com desempate estável por vitórias.
      </SectionHeading>
      <Suspense fallback={<LeaderboardSkeleton />}>
        <LeaderboardContent searchParams={props.searchParams} />
      </Suspense>
    </div>
  );
}

async function LeaderboardContent({ searchParams }: { searchParams: PageProps<"/leaderboard">["searchParams"] }) {
  const params = parseLeaderboardParams(await searchParams);
  // Erros da fonte de dados sobem para app/leaderboard/error.tsx.
  const data = await getLeaderboard({
    board: params.board,
    query: params.q,
    page: params.page,
    pageSize: LEADERBOARD_PAGE_SIZE,
  });
  const meta = BOARD_META[data.board];

  return (
    <div className="mt-8">
      <BoardTabs active={data.board} query={data.query} />
      <div className="mt-6 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="max-w-xl text-sm text-fg-muted">
          <p>{meta.description}</p>
          {data.board === "ranked" && !getDataSourceInfo().isDemo ? (
            <p className="mt-2 text-fg-subtle">
              O jogo não tem ranking próprio do Competitivo: aqui aparecem os jogadores encontrados nos rankings PvP
              e contra bots, e a lista pode estar incompleta.
            </p>
          ) : null}
        </div>
        <SearchForm board={data.board} query={data.query} />
      </div>

      <p className="mt-6 font-mono text-xs text-fg-subtle" aria-live="polite">
        {data.query
          ? `${formatInt(data.total)} resultado${data.total === 1 ? "" : "s"} para “${data.query}”`
          : `${formatInt(data.total)} jogador${data.total === 1 ? "" : "es"}`}{" "}
        {data.updatedAt ? ` · atualizado em ${formatDate(data.updatedAt)}` : ""}
      </p>

      <div className="mt-4">
        {data.entries.length > 0 ? (
          <>
            <LeaderboardTable board={data.board} entries={data.entries} />
            <Pagination board={data.board} query={data.query} page={data.page} totalPages={data.totalPages} />
          </>
        ) : data.query ? (
          <StateMessage
            title={`Nenhum jogador encontrado para “${data.query}”`}
            action={
              <Link
                href={leaderboardHref({ board: data.board })}
                className="inline-flex min-h-11 items-center text-sm font-semibold text-accent hover:underline"
              >
                Limpar busca
              </Link>
            }
          >
            Confira a grafia ou tente parte do nome. A busca aceita nome de exibição e @usuário.
          </StateMessage>
        ) : (
          <StateMessage title="Ninguém neste ranking ainda">
            Assim que alguém terminar uma partida que conte para este ranking, a classificação aparece aqui.
          </StateMessage>
        )}
      </div>
    </div>
  );
}
