import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { SectionHeading } from "@/components/ui/section-heading";
import { AdminGate } from "@/features/admin/admin-gate";
import { getUpdateForEdit } from "@/features/admin/data";
import { UpdateForm } from "@/features/admin/update-form";

export const metadata: Metadata = { title: "Editar atualização" };

export default function EditUpdatePage(props: PageProps<"/admin/updates/[id]">) {
  return (
    <Suspense fallback={<div className="skeleton h-96 w-full max-w-3xl" aria-label="Carregando" />}>
      <AdminGate>
        <EditUpdate params={props.params} />
      </AdminGate>
    </Suspense>
  );
}

async function EditUpdate({ params }: { params: PageProps<"/admin/updates/[id]">["params"] }) {
  const update = await getUpdateForEdit((await params).id);
  if (!update) notFound();
  return (
    <>
      <SectionHeading eyebrow={update.status === "published" ? "Publicada" : "Rascunho"} title="Editar atualização" as="h1" />
      <div className="mt-8">
        <UpdateForm
          id={update.id}
          initial={{ slug: update.slug, title: update.title, summary: update.summary, body: update.body, tag: update.tag }}
        />
      </div>
    </>
  );
}
