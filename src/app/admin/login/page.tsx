import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { SectionHeading } from "@/components/ui/section-heading";
import { AdminNotConfigured } from "@/features/admin/admin-gate";
import { LoginForm } from "@/features/admin/login-form";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export const metadata: Metadata = { title: "Entrar" };

export default function AdminLoginPage(props: PageProps<"/admin/login">) {
  return (
    <Suspense fallback={<div className="skeleton h-64 w-full max-w-md" aria-label="Carregando" />}>
      <LoginContent searchParams={props.searchParams} />
    </Suspense>
  );
}

async function LoginContent({ searchParams }: { searchParams: PageProps<"/admin/login">["searchParams"] }) {
  // Configuração lida por requisição (variáveis de runtime), nunca congelada no build.
  await connection();
  if (!isSupabaseConfigured()) return <AdminNotConfigured />;
  const linkError = (await searchParams).error === "link";
  return (
    <div className="max-w-md">
      <SectionHeading eyebrow="Acesso restrito" title="Entrar" as="h1">
        Enviamos um link de entrada para o seu e-mail. Não há senha.
      </SectionHeading>
      {linkError ? (
        <p role="alert" className="mt-6 border border-loss/50 bg-surface px-4 py-3 text-sm text-loss">
          O link é inválido ou expirou. Peça um novo.
        </p>
      ) : null}
      <div className="mt-8">
        <LoginForm />
      </div>
    </div>
  );
}
