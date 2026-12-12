import type { Metadata } from "next";
import { Suspense } from "react";
import { SectionHeading } from "@/components/ui/section-heading";
import { AdminNotConfigured } from "@/features/admin/admin-gate";
import { LoginForm } from "@/features/admin/login-form";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export const metadata: Metadata = { title: "Entrar" };

export default function AdminLoginPage(props: PageProps<"/admin/login">) {
  if (!isSupabaseConfigured()) return <AdminNotConfigured />;
  return (
    <div className="max-w-md">
      <SectionHeading eyebrow="Acesso restrito" title="Entrar" as="h1">
        Enviamos um link de entrada para o seu e-mail. Não há senha.
      </SectionHeading>
      <Suspense fallback={null}>
        <LinkError searchParams={props.searchParams} />
      </Suspense>
      <div className="mt-8">
        <LoginForm />
      </div>
    </div>
  );
}

async function LinkError({ searchParams }: { searchParams: PageProps<"/admin/login">["searchParams"] }) {
  if ((await searchParams).error !== "link") return null;
  return (
    <p role="alert" className="mt-6 border border-loss/50 bg-surface px-4 py-3 text-sm text-loss">
      O link é inválido ou expirou. Peça um novo.
    </p>
  );
}
