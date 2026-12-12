import type { Metadata } from "next";
import { Suspense } from "react";
import { SectionHeading } from "@/components/ui/section-heading";
import { AdminGate } from "@/features/admin/admin-gate";
import { UpdateForm } from "@/features/admin/update-form";

export const metadata: Metadata = { title: "Nova atualização" };

export default function NewUpdatePage() {
  return (
    <Suspense fallback={<div className="skeleton h-96 w-full max-w-3xl" aria-label="Carregando" />}>
      <AdminGate>
        <SectionHeading eyebrow="Atualizações" title="Nova atualização" as="h1" />
        <div className="mt-8">
          <UpdateForm />
        </div>
      </AdminGate>
    </Suspense>
  );
}
