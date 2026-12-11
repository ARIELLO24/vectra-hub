import "server-only";
import { getServerEnv } from "@/lib/env";
import { createMockProvider } from "./mock-provider";
import { DataSourceError, type VectraDataProvider } from "./provider";

/**
 * Escolhe a fonte de dados pela variável VECTRA_DATA_SOURCE.
 * "opencloud" ainda não está implementado: falha de forma explícita em vez de cair
 * silenciosamente no mock (não misturar dados fictícios e reais).
 */
export function getDataProvider(): VectraDataProvider {
  const env = getServerEnv();
  if (env.VECTRA_DATA_SOURCE === "mock") return createMockProvider(env.VECTRA_MOCK_SCENARIO);
  throw new DataSourceError(
    "A fonte 'opencloud' ainda não foi implementada. Use VECTRA_DATA_SOURCE=mock (ver docs/ARCHITECTURE.md).",
  );
}

export { DataSourceError } from "./provider";
export type { VectraDataProvider } from "./provider";
