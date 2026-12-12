import Form from "next/form";
import { SEARCH_MAX_LENGTH } from "@/lib/validation/params";
import { DEFAULT_BOARD, type Board } from "@/types/vectra";

/** Busca por nome via GET: funciona sem JS; com JS, o <Form> do Next navega no cliente. */
export function SearchForm({ board, query }: { board: Board; query: string }) {
  return (
    <Form action="/leaderboard" role="search" className="flex w-full max-w-md gap-2">
      {board !== DEFAULT_BOARD ? <input type="hidden" name="board" value={board} /> : null}
      <label htmlFor="busca-jogador" className="sr-only">
        Buscar jogador por nome
      </label>
      <input
        id="busca-jogador"
        name="q"
        type="search"
        defaultValue={query}
        maxLength={SEARCH_MAX_LENGTH}
        placeholder="Buscar jogador"
        autoComplete="off"
        className="min-h-11 w-full min-w-0 border border-line-strong bg-surface px-4 text-fg placeholder:text-fg-subtle focus:border-accent focus:outline-none"
      />
      <button
        type="submit"
        className="min-h-11 shrink-0 border border-line-strong px-4 text-sm font-semibold text-fg transition-colors hover:border-fg-muted hover:bg-surface-2"
      >
        Buscar
      </button>
    </Form>
  );
}
