import Link from "next/link";
import { PlayerAvatar } from "@/components/vectra/player-avatar";
import { RankBadge } from "@/components/vectra/rank-badge";
import { formatInt, formatPercent } from "@/lib/format";
import type { Board, LeaderboardEntry } from "@/types/vectra";
import { BOARD_META } from "../board-meta";

export function LeaderboardTable({ board, entries }: { board: Board; entries: LeaderboardEntry[] }) {
  const meta = BOARD_META[board];
  return (
    <table className="w-full table-fixed border-collapse text-left">
      <caption className="sr-only">
        Ranking {meta.label}: posição, jogador, {meta.scoreLabel.toLowerCase()}, partidas e taxa de vitória
      </caption>
      <thead>
        <tr className="border-b border-line font-mono text-xs uppercase tracking-wider text-fg-subtle">
          <th scope="col" className="w-12 py-3 font-normal sm:w-16">
            #
          </th>
          <th scope="col" className="py-3 font-normal">
            Jogador
          </th>
          <th scope="col" className="hidden w-40 py-3 font-normal md:table-cell">
            {board === "ranked" ? "Elo" : "Nível"}
          </th>
          <th scope="col" className="hidden w-24 py-3 text-right font-normal sm:table-cell">
            Partidas
          </th>
          <th scope="col" className="hidden w-24 py-3 text-right font-normal lg:table-cell">
            Vitórias
          </th>
          <th scope="col" className="w-24 py-3 text-right font-normal sm:w-32">
            {meta.scoreLabel}
          </th>
        </tr>
      </thead>
      <tbody>
        {entries.map((entry) => (
          <tr key={entry.robloxUserId} className="border-b border-line transition-colors hover:bg-surface">
            <td className={`py-3 font-mono text-sm tabular-nums ${entry.position <= 3 ? "text-accent" : "text-fg-subtle"}`}>
              {String(entry.position).padStart(2, "0")}
            </td>
            <td className="py-3">
              <Link
                href={`/players/${entry.robloxUserId}`}
                className="flex min-w-0 items-center gap-3 hover:text-accent"
              >
                <PlayerAvatar name={entry.displayName} avatarUrl={entry.avatarUrl} size={32} />
                <span className="min-w-0">
                  <span className="block truncate font-semibold">{entry.displayName}</span>
                  <span className="block truncate font-mono text-xs text-fg-subtle">@{entry.username}</span>
                </span>
              </Link>
            </td>
            <td className="hidden py-3 md:table-cell">
              {board === "ranked" ? (
                <RankBadge points={entry.score} />
              ) : (
                <span className="font-mono text-sm text-fg-muted">Nível {entry.level}</span>
              )}
            </td>
            <td className="hidden py-3 text-right font-mono text-sm tabular-nums text-fg-muted sm:table-cell">
              {formatInt(entry.matches)}
            </td>
            <td className="hidden py-3 text-right font-mono text-sm tabular-nums text-fg-muted lg:table-cell">
              {formatPercent(entry.matches > 0 ? entry.wins / entry.matches : null)}
            </td>
            <td className="py-3 text-right font-mono font-semibold tabular-nums">{formatInt(entry.score)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export function LeaderboardSkeleton() {
  return (
    <div aria-hidden="true" className="mt-6">
      <div className="flex gap-2 border-b border-line pb-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="skeleton h-6 w-24" />
        ))}
      </div>
      <div className="skeleton mt-6 h-11 w-full max-w-md" />
      <div className="mt-6 divide-y divide-line">
        {Array.from({ length: 10 }, (_, i) => (
          <div key={i} className="flex items-center gap-4 py-3">
            <div className="skeleton h-4 w-6" />
            <div className="skeleton size-8" />
            <div className="skeleton h-4 flex-1" />
            <div className="skeleton h-4 w-16" />
          </div>
        ))}
      </div>
      <span className="sr-only">Carregando ranking…</span>
    </div>
  );
}
