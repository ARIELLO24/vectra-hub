"use client";

import { useActionState } from "react";
import { sendMagicLink, type LoginState } from "./actions";

export function LoginForm() {
  const [state, action, pending] = useActionState<LoginState, FormData>(sendMagicLink, { status: "idle" });

  if (state.status === "sent") {
    return (
      <div role="status" className="border border-line bg-surface p-6">
        <p className="font-semibold">Confira seu e-mail.</p>
        <p className="mt-2 text-sm text-fg-muted">
          Se esse e-mail tiver acesso ao painel, enviamos um link de entrada. Ele vale por 1 hora.
        </p>
      </div>
    );
  }

  return (
    <form action={action} className="flex flex-col gap-4" noValidate>
      <div className="flex flex-col gap-2">
        <label htmlFor="email" className="text-sm font-semibold">
          E-mail
        </label>
        <input
          id="email"
          name="email"
          type="email"
          required
          maxLength={254}
          autoComplete="email"
          aria-invalid={state.status === "error" || undefined}
          aria-describedby={state.status === "error" ? "login-erro" : undefined}
          className="min-h-11 border border-line-strong bg-surface px-4 text-fg focus:border-accent focus:outline-none"
        />
      </div>
      {state.status === "error" ? (
        <p id="login-erro" role="alert" className="text-sm text-loss">
          {state.message}
        </p>
      ) : null}
      <button
        type="submit"
        disabled={pending}
        className="inline-flex min-h-11 items-center justify-center bg-accent px-5 text-sm font-semibold text-accent-ink hover:bg-[#ff9d47] disabled:opacity-60"
      >
        {pending ? "Enviando…" : "Enviar link de entrada"}
      </button>
    </form>
  );
}
