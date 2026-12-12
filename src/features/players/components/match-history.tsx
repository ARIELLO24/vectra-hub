"use client";

import { useState } from "react";
import { formatDate, formatInt } from "@/lib/format";
import { mapName, queueName } from "@/lib/game/rules";
import type { MatchRecord } from "@/types/vectra";

const teamFilters = ["all", "pvp", "bots"] as const;
type TeamFilter = (typeof teamFilters)[number];

const teamLabels: Record<TeamFilter, string> = {
  all: "Todas as partidas",
  pvp: "Só jogadores",
  bots: "Com bots",
};

const resultLabels: Record<MatchRecord["result"], string> = {
  win: "Vitória",
  loss: "Derrota",
  none: "Sem vencedor",
};

const resultColors: Record<MatchRecord["result"], string> = {
  win: "text-win",
  loss: "text-loss",
  none: "text-fg-muted",
};

export function MatchHistory({ history }: { history: MatchRecord[] }) {
  const [team, setTeam] = useState<TeamFilter>("all");
  const matches = history
    .map((match, index) => ({ match, index }))
    .filter(({ match }) => team === "all" || match.vsBots === (team === "bots"));

  return (
    <section aria-labelledby="partidas">
      <div className="border-b border-line pb-4">
        <h2 id="partidas" className="text-xl font-bold uppercase tracking-tight">Partidas recentes</h2>
        <p className="mt-2 text-sm text-fg-muted">O jogo guarda até 10 partidas por jogador.</p>
      </div>
      {history.length === 0 ? (
        <p className="py-6 text-fg-muted">Nenhuma partida no histórico.</p>
      ) : (
        <>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <label className="flex flex-wrap items-center gap-2 text-sm">
              Tipo de partida
              <select
                value={team}
                onChange={(event) => setTeam(teamFilters.find((filter) => filter === event.target.value) ?? "all")}
                className="min-h-11 border border-line bg-surface px-3 text-fg focus-visible:outline-2 focus-visible:outline-accent"
              >
                {teamFilters.map((filter) => <option key={filter} value={filter}>{teamLabels[filter]}</option>)}
              </select>
            </label>
            <p role="status" className="text-sm text-fg-muted">
              {matches.length === 1 ? "1 partida exibida" : `${matches.length} partidas exibidas`}
            </p>
          </div>
          {matches.length === 0 ? (
            <p className="py-6 text-fg-muted">Nenhuma partida corresponde ao filtro.</p>
          ) : (
            <ol className="divide-y divide-line">
              {matches.map(({ match, index }) => (
                <li key={`${match.playedAt}-${index}`}>
                  <details className="group py-2">
                    <summary className="min-h-11 cursor-pointer py-3 focus-visible:outline-2 focus-visible:outline-accent">
                      <span className={`font-semibold ${resultColors[match.result]}`}>{resultLabels[match.result]}</span>
                      <span className="ml-2 text-sm text-fg-muted">· {queueName(match.queue)}{match.vsBots ? " · com bots" : ""}</span>
                      <span className="mt-1 block text-sm text-fg-muted">
                        {mapName(match.map)} · <time dateTime={match.playedAt}>{formatDate(match.playedAt)}</time>
                      </span>
                      <span className="mt-1 block font-mono text-sm">Placar {match.score[0]}–{match.score[1]}</span>
                    </summary>
                    <dl className="mb-2 grid grid-cols-2 gap-3 bg-surface-2 p-4 text-sm sm:grid-cols-4">
                      <MatchStat label="Abates" value={formatInt(match.kills)} />
                      <MatchStat label="Mortes" value={formatInt(match.deaths)} />
                      <MatchStat label="Headshots" value={formatInt(match.headshots)} />
                      <MatchStat label="Dano" value={formatInt(match.damage)} />
                      {match.mvp && <MatchStat label="Destaque" value="MVP" />}
                      {match.rankDelta !== null && (
                        <MatchStat label="Pontos no Competitivo" value={`${match.rankDelta > 0 ? "+" : ""}${formatInt(match.rankDelta)}`} />
                      )}
                    </dl>
                  </details>
                </li>
              ))}
            </ol>
          )}
        </>
      )}
    </section>
  );
}

function MatchStat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-fg-muted">{label}</dt>
      <dd className="mt-1 font-mono tabular-nums">{value}</dd>
    </div>
  );
}
