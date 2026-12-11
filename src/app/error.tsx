"use client";

import { RouteError } from "@/components/ui/route-error";

export default function AppError(props: { error: Error & { digest?: string }; retry: () => void }) {
  return <RouteError title="Algo deu errado" {...props} />;
}
