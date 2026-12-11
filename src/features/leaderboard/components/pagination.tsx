import Link from "next/link";
import type { Board } from "@/types/vectra";
import { leaderboardHref } from "../board-meta";

interface Props {
  board: Board;
  query: string;
  page: number;
  totalPages: number;
}

const linkCls =
  "inline-flex min-h-11 items-center whitespace-nowrap border border-line-strong px-3 sm:px-4 text-sm font-semibold transition-colors hover:border-fg-muted hover:bg-surface-2";
const disabledCls = "inline-flex min-h-11 items-center whitespace-nowrap border border-line px-3 sm:px-4 text-sm text-fg-subtle";

export function Pagination({ board, query, page, totalPages }: Props) {
  if (totalPages <= 1) return null;
  return (
    <nav aria-label="Paginação do ranking" className="mt-8 flex items-center justify-between gap-4">
      {page > 1 ? (
        <Link className={linkCls} href={leaderboardHref({ board, q: query, page: page - 1 })} rel="prev">
          ← Anterior
        </Link>
      ) : (
        <span className={disabledCls} aria-disabled="true">
          ← Anterior
        </span>
      )}
      <p className="whitespace-nowrap font-mono text-sm text-fg-muted">
        <span className="hidden sm:inline">Página </span>
        <span className="text-fg">{page}</span>
        <span className="sm:hidden"> / </span>
        <span className="hidden sm:inline"> de </span>
        {totalPages}
        <span className="sr-only sm:hidden"> páginas</span>
      </p>
      {page < totalPages ? (
        <Link className={linkCls} href={leaderboardHref({ board, q: query, page: page + 1 })} rel="next">
          Próxima →
        </Link>
      ) : (
        <span className={disabledCls} aria-disabled="true">
          Próxima →
        </span>
      )}
    </nav>
  );
}
