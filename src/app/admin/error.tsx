"use client";

import { RouteError } from "@/components/ui/route-error";

export default function AdminError(props: { error: Error & { digest?: string }; retry: () => void }) {
  return <RouteError title="Não foi possível concluir a ação" {...props} />;
}
