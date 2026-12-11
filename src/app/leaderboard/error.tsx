"use client";

import { RouteError } from "@/components/ui/route-error";

export default function LeaderboardError(props: { error: Error & { digest?: string }; retry: () => void }) {
  return <RouteError title="Não foi possível carregar o ranking" {...props} />;
}
