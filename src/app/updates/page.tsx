import type { Metadata } from "next";
import { SectionHeading } from "@/components/ui/section-heading";
import { Suspense } from "react";
import { PublishedUpdates, UpdateListSkeleton } from "@/features/updates/published-updates";

export const metadata: Metadata = {
  title: "Atualizações",
  description: "Changelog e anúncios do VECTRA: mapas, armas, sistemas e temporadas.",
};

export default function UpdatesPage() {
  return (
    <div className="container-page pt-14">
      <SectionHeading eyebrow="Changelog" title="Atualizações" as="h1">
        O que mudou no VECTRA, da mais recente para a mais antiga.
      </SectionHeading>
      <Suspense fallback={<UpdateListSkeleton rows={4} />}>
        <PublishedUpdates />
      </Suspense>
    </div>
  );
}
