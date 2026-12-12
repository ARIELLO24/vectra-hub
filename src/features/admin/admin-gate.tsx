import { redirect } from "next/navigation";
import { connection } from "next/server";
import type { ReactNode } from "react";
import { StateMessage } from "@/components/ui/state-message";
import { getAdminState } from "@/lib/auth/admin";
import { signOut } from "./actions";

/**
 * Barreira das páginas do /admin (no servidor). Os filhos só são renderizados — e só buscam dados —
 * quando o usuário é admin. As Server Actions conferem de novo por conta própria (requireAdmin).
 */
export async function AdminGate({ children }: { children: ReactNode }) {
  // Sempre por requisição: a barreira nunca vira HTML pré-renderizado no build.
  await connection();
  const state = await getAdminState();

  if (state.kind === "not-configured") return <AdminNotConfigured />;
  if (state.kind === "anonymous") redirect("/admin/login");
  if (state.kind === "forbidden") {
    return (
      <StateMessage
        tone="error"
        title="Sem permissão"
        action={
          <form action={signOut}>
            <button type="submit" className="inline-flex min-h-11 items-center text-sm font-semibold text-accent hover:underline">
              Sair
            </button>
          </form>
        }
      >
        {state.email ? <>A conta {state.email} não tem acesso ao painel.</> : <>Esta conta não tem acesso ao painel.</>}
      </StateMessage>
    );
  }
  return <>{children}</>;
}

export function AdminNotConfigured() {
  return (
    <StateMessage title="Painel não configurado">
      <p>
        O painel usa Supabase (banco e login), que ainda não foi conectado a este ambiente. Veja{" "}
        <code className="font-mono text-fg">docs/ADMIN_SETUP.md</code> para configurar.
      </p>
    </StateMessage>
  );
}
