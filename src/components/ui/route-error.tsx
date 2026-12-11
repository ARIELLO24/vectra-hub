"use client";

import { useEffect } from "react";
import { StateMessage } from "./state-message";

interface Props {
  title: string;
  error: Error & { digest?: string };
  retry: () => void;
}

/**
 * Corpo comum dos error.tsx. Não mostra detalhes técnicos ao usuário; o digest identifica o erro
 * nos logs do servidor sem expor a mensagem original.
 */
export function RouteError({ title, error, retry }: Props) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="container-page py-14">
      <StateMessage
        tone="error"
        title={title}
        action={
          <button
            type="button"
            onClick={() => retry()}
            className="inline-flex min-h-11 items-center bg-accent px-5 text-sm font-semibold text-accent-ink hover:bg-[#ff9d47]"
          >
            Tentar de novo
          </button>
        }
      >
        <p>A fonte de dados não respondeu. Isso costuma passar em poucos minutos.</p>
        {error.digest ? <p className="mt-2 font-mono text-xs text-fg-subtle">Código: {error.digest}</p> : null}
      </StateMessage>
    </div>
  );
}
