import type { ReactNode } from "react";

interface Props {
  tone?: "empty" | "error";
  title: string;
  children?: ReactNode;
  action?: ReactNode;
}

/** Estado vazio ou de erro, com texto e ação claros. Erros são anunciados a leitores de tela. */
export function StateMessage({ tone = "empty", title, children, action }: Props) {
  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className="flex flex-col items-start gap-3 border border-dashed border-line-strong px-6 py-10 sm:px-10"
    >
      <p className="eyebrow">{tone === "error" ? "Erro" : "Nada por aqui"}</p>
      <h2 className="text-xl font-semibold text-fg">{title}</h2>
      {children ? <div className="max-w-prose text-fg-muted">{children}</div> : null}
      {action ? <div className="mt-2">{action}</div> : null}
    </div>
  );
}
