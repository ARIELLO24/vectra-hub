import Link from "next/link";
import { PlayerAvatar } from "@/components/vectra/player-avatar";
import { getLeaderboard } from "@/lib/data/queries";
import { formatInt } from "@/lib/format";
import { DEFAULT_BOARD } from "@/types/vectra";

export async function TopPlayers() {
  let entries;
  try {
    entries = (await getLeaderboard({ board: DEFAULT_BOARD, query: "", page: 1, pageSize: 5 })).entries;
  } catch {
    return (
      <p role="status" className="py-8 text-sm text-fg-muted">
        O ranking está indisponível no momento. Tente novamente em alguns minutos.
      </p>
    );
  }
  if (entries.length === 0) {
    return <p className="py-8 text-sm text-fg-muted">Ninguém pontuou neste ranking ainda. A primeira posição está livre.</p>;
  }
  return (
    <ol className="divide-y divide-line">
      {entries.map((entry) => (
        <li key={entry.robloxUserId}>
          <Link
            href={`/players/${entry.robloxUserId}`}
            className="grid grid-cols-[2rem_auto_1fr_auto] items-center gap-4 py-4 transition-colors hover:bg-surface"
          >
            <span className={`font-mono text-sm ${entry.position === 1 ? "text-accent" : "text-fg-subtle"}`}>
              {String(entry.position).padStart(2, "0")}
            </span>
            <PlayerAvatar name={entry.displayName} avatarUrl={entry.avatarUrl} />
            <span className="min-w-0">
              <span className="block truncate font-semibold">{entry.displayName}</span>
              <span className="block truncate font-mono text-xs text-fg-subtle">Nível {entry.level}</span>
            </span>
            <span className="text-right font-mono tabular-nums">
              {formatInt(entry.score)}
              <span className="ml-1 text-xs text-fg-subtle">pts</span>
            </span>
          </Link>
        </li>
      ))}
    </ol>
  );
}

export function TopPlayersSkeleton() {
  return (
    <div aria-hidden="true" className="divide-y divide-line">
      {[0, 1, 2, 3, 4].map((i) => (
        <div key={i} className="flex items-center gap-4 py-4">
          <div className="skeleton h-4 w-6" />
          <div className="skeleton size-9" />
          <div className="skeleton h-4 flex-1" />
          <div className="skeleton h-4 w-16" />
        </div>
      ))}
    </div>
  );
}
