"use client";

import { deleteUpdate } from "./actions";

/** Remoção com confirmação. A ação no servidor confere o admin de novo. */
export function DeleteButton({ id, title }: { id: string; title: string }) {
  return (
    <form
      action={deleteUpdate}
      onSubmit={(event) => {
        if (!window.confirm(`Remover "${title}"? Isso não pode ser desfeito.`)) event.preventDefault();
      }}
    >
      <input type="hidden" name="id" value={id} />
      <button type="submit" className="inline-flex min-h-11 items-center px-2 text-sm text-loss hover:underline">
        Remover<span className="sr-only"> {title}</span>
      </button>
    </form>
  );
}
