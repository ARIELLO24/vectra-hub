import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { getDataSourceInfo } from "@/lib/data/queries";
import { formatInt } from "@/lib/format";
import { mapName, queueName } from "@/lib/game/rules";
import { getPublicMatchPage } from "@/lib/roblox/public-matches";

export const metadata: Metadata = {
  title: "Histórico global de partidas",
  description: "Veja os resultados e participantes das partidas recentes do VECTRA.",
};

const matchTime = new Intl.DateTimeFormat("pt-BR", {
  dateStyle: "short",
  timeStyle: "short",
  timeZone: "America/Sao_Paulo",
});

export default function MatchesPage({ searchParams }: PageProps<"/matches">) {
  return (
    <div className="container-page pt-14">
      <header className="border-b border-line pb-6">
        <h1 className="text-4xl font-bold uppercase tracking-tight sm:text-5xl">Histórico global de partidas</h1>
        <p className="mt-3 text-fg-muted">
          Resultados dos servidores do VECTRA, do mais recente ao mais antigo. Horários de Brasília.
        </p>
      </header>
      <Suspense fallback={<p role="status" className="py-6 text-fg-muted">Carregando partidas…</p>}>
        <MatchList searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function MatchList({ searchParams }: Pick<PageProps<"/matches">, "searchParams">) {
  await connection();
  if (getDataSourceInfo().isDemo) {
    return <p className="py-6 text-fg-muted">O histórico global está disponível com a fonte de dados do Roblox.</p>;
  }

  const { cursor } = await searchParams;
  const pageToken = typeof cursor === "string" && cursor.length <= 2048 ? cursor : "";
  let page: Awaited<ReturnType<typeof getPublicMatchPage>>;
  try {
    page = await getPublicMatchPage(pageToken);
  } catch {
    return (
      <div className="py-6 text-fg-muted">
        <p role="alert">Não foi possível carregar o histórico. Tente novamente em instantes.</p>
        {pageToken && <Link href="/matches" className="mt-3 inline-block underline">Voltar às partidas recentes</Link>}
      </div>
    );
  }

  return (
    <>
      {page.matches.length === 0 && (
        <p className="py-6 text-fg-muted">{pageToken ? "Nenhuma partida nesta página." : "Nenhuma partida registrada no histórico global ainda."}</p>
      )}
      <ol className="divide-y divide-line">
        {page.matches.map((match) => (
          <li key={match.id} className="py-3">
            <details>
              <summary className="min-h-11 cursor-pointer py-3 focus-visible:outline-2 focus-visible:outline-accent">
                <span className="font-semibold">{queueName(match.queue)} · {mapName(match.map ?? null)}</span>
                <span className="mt-1 block text-sm text-fg-muted">
                  <time dateTime={new Date(match.finishedAt).toISOString()}>{matchTime.format(match.finishedAt)}</time>
                  {match.vsBots ? " · Com bots" : " · Só jogadores"}
                </span>
                <span className="mt-1 block font-mono text-sm">
                  Time A {match.score[0]}–{match.score[1]} Time B · {match.winner ? `Time ${match.winner} venceu` : "Sem vencedor"}
                </span>
              </summary>
              <div className="grid gap-4 bg-surface-2 p-4 sm:grid-cols-2">
                {(["A", "B"] as const).map((team) => {
                  const players = match.players.filter((player) => player.squad === team);
                  return (
                    <div key={team}>
                      <h2 className="font-semibold">Time {team}</h2>
                      {players.length === 0 ? (
                        <p className="text-sm text-fg-muted">Nenhum jogador registrado neste time.</p>
                      ) : (
                        <ul className="mt-2 space-y-2">
                          {players.map((player) => (
                            <li key={player.userId} className="text-sm">
                              <span className="break-all font-semibold">@{player.name}</span>
                              {player.mvp && <span className="ml-2 text-accent">MVP</span>}
                              <span className="block text-fg-muted">{formatInt(player.kills)} abates · {formatInt(player.deaths)} mortes</span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  );
                })}
              </div>
            </details>
          </li>
        ))}
      </ol>
      {(pageToken || page.nextPageToken) && (
        <nav aria-label="Páginas do histórico" className="flex flex-wrap gap-4 border-t border-line py-4">
          {pageToken && <Link href="/matches" className="inline-flex min-h-11 items-center underline">Partidas recentes</Link>}
          {page.nextPageToken && (
            <Link href={{ pathname: "/matches", query: { cursor: page.nextPageToken } }} className="inline-flex min-h-11 items-center underline">
              Partidas anteriores
            </Link>
          )}
        </nav>
      )}
    </>
  );
}
