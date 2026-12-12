"use client";

import Link from "next/link";
import { useActionState } from "react";
import { UPDATE_TAGS } from "@/content/updates";
import { UPDATE_LIMITS, type UpdateFormValues } from "@/lib/validation/update";
import { saveUpdate, type UpdateFormState } from "./actions";

type Values = Partial<Record<keyof UpdateFormValues, string>>;

const inputCls =
  "w-full border border-line-strong bg-surface px-4 py-2.5 text-fg focus:border-accent focus:outline-none aria-[invalid=true]:border-loss";

function Field({
  name,
  label,
  hint,
  errors,
  children,
}: {
  name: string;
  label: string;
  hint?: string;
  errors?: string[];
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={name} className="text-sm font-semibold">
        {label}
      </label>
      {children}
      {hint ? (
        <p id={`${name}-dica`} className="text-xs text-fg-subtle">
          {hint}
        </p>
      ) : null}
      {errors?.length ? (
        <p id={`${name}-erro`} className="text-sm text-loss">
          {errors[0]}
        </p>
      ) : null}
    </div>
  );
}

export function UpdateForm({ id, initial }: { id?: string; initial?: Values }) {
  const [state, action, pending] = useActionState<UpdateFormState, FormData>(saveUpdate, { status: "idle" });
  const values = state.status === "error" && state.values ? state.values : (initial ?? {});
  const errors = state.status === "error" ? (state.fieldErrors ?? {}) : {};
  const describe = (name: keyof UpdateFormValues, hint = false) =>
    [hint ? `${name}-dica` : null, errors[name]?.length ? `${name}-erro` : null].filter(Boolean).join(" ") || undefined;

  return (
    // key: remonta os campos com os valores devolvidos após um erro.
    <form key={JSON.stringify(values)} action={action} className="flex max-w-3xl flex-col gap-6" noValidate>
      {id ? <input type="hidden" name="id" value={id} /> : null}

      {state.status === "error" ? (
        <p role="alert" className="border border-loss/50 bg-surface px-4 py-3 text-sm text-loss">
          {state.message}
        </p>
      ) : null}

      <Field name="title" label="Título" errors={errors.title}>
        <input
          id="title"
          name="title"
          required
          maxLength={UPDATE_LIMITS.title}
          defaultValue={values.title}
          aria-invalid={!!errors.title?.length}
          aria-describedby={describe("title")}
          className={inputCls}
        />
      </Field>

      <div className="grid gap-6 sm:grid-cols-2">
        <Field name="slug" label="Slug (endereço)" hint="Ex.: novo-mapa → /updates/novo-mapa" errors={errors.slug}>
          <input
            id="slug"
            name="slug"
            required
            maxLength={UPDATE_LIMITS.slug}
            pattern="[a-z0-9]+(-[a-z0-9]+)*"
            defaultValue={values.slug}
            aria-invalid={!!errors.slug?.length}
            aria-describedby={describe("slug", true)}
            className={`${inputCls} font-mono`}
          />
        </Field>
        <Field name="tag" label="Categoria" errors={errors.tag}>
          <select
            id="tag"
            name="tag"
            required
            defaultValue={values.tag ?? ""}
            aria-invalid={!!errors.tag?.length}
            aria-describedby={describe("tag")}
            className={`${inputCls} min-h-11`}
          >
            <option value="" disabled>
              Escolha…
            </option>
            {UPDATE_TAGS.map((tag) => (
              <option key={tag} value={tag}>
                {tag}
              </option>
            ))}
          </select>
        </Field>
      </div>

      <Field name="summary" label="Resumo" hint={`Aparece na lista. Até ${UPDATE_LIMITS.summary} caracteres.`} errors={errors.summary}>
        <textarea
          id="summary"
          name="summary"
          required
          rows={2}
          maxLength={UPDATE_LIMITS.summary}
          defaultValue={values.summary}
          aria-invalid={!!errors.summary?.length}
          aria-describedby={describe("summary", true)}
          className={inputCls}
        />
      </Field>

      <Field name="body" label="Texto" hint="Texto puro. Separe parágrafos com uma linha em branco." errors={errors.body}>
        <textarea
          id="body"
          name="body"
          required
          rows={10}
          maxLength={UPDATE_LIMITS.body}
          defaultValue={values.body}
          aria-invalid={!!errors.body?.length}
          aria-describedby={describe("body", true)}
          className={inputCls}
        />
      </Field>

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="submit"
          disabled={pending}
          className="inline-flex min-h-11 items-center bg-accent px-5 text-sm font-semibold text-accent-ink hover:bg-[#ff9d47] disabled:opacity-60"
        >
          {pending ? "Salvando…" : id ? "Salvar alterações" : "Criar rascunho"}
        </button>
        <Link href="/admin" className="inline-flex min-h-11 items-center px-3 text-sm text-fg-muted hover:text-fg">
          Cancelar
        </Link>
      </div>
      <p className="text-xs text-fg-subtle">Salvar não publica. A publicação é feita na lista do painel.</p>
    </form>
  );
}
