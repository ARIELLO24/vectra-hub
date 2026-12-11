import Link from "next/link";
import { BOARDS, type Board } from "@/types/vectra";
import { BOARD_META, leaderboardHref } from "../board-meta";

/** Troca de ranking por link (funciona sem JS e preserva a busca; volta para a página 1). */
export function BoardTabs({ active, query }: { active: Board; query: string }) {
  return (
    <nav aria-label="Tipo de ranking" className="-mx-1 overflow-x-auto">
      <ul className="flex min-w-max gap-1 border-b border-line px-1">
        {BOARDS.map((board) => {
          const isActive = board === active;
          return (
            <li key={board}>
              <Link
                href={leaderboardHref({ board, q: query })}
                aria-current={isActive ? "page" : undefined}
                scroll={false}
                className={`relative inline-flex min-h-12 items-center px-4 text-sm font-semibold uppercase tracking-wide transition-colors ${
                  isActive ? "text-fg" : "text-fg-muted hover:text-fg"
                }`}
              >
                {BOARD_META[board].label}
                {isActive ? <span aria-hidden="true" className="absolute inset-x-3 -bottom-px h-0.5 bg-accent" /> : null}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
