import type {
  DataSourceInfo,
  HubOverview,
  LeaderboardPage,
  LeaderboardQuery,
  PublicPlayer,
} from "@/types/vectra";

/**
 * Contrato de leitura do Vectra Hub. A interface só conhece este contrato; as implementações são:
 * - MockProvider: fixtures determinísticas (dados de demonstração, sempre rotulados na interface).
 * - Open Cloud (futuro): leitura no servidor dos DataStores do jogo, ver docs/ARCHITECTURE.md.
 * Nenhuma implementação mistura dados fictícios e reais.
 */
export interface VectraDataProvider {
  readonly source: DataSourceInfo;
  getLeaderboard(query: LeaderboardQuery): Promise<LeaderboardPage>;
  /** null quando o jogador não existe ou não tem dados públicos. */
  getPlayer(robloxUserId: number): Promise<PublicPlayer | null>;
  getOverview(): Promise<HubOverview>;
}

export class DataSourceError extends Error {
  constructor(message: string, options?: { cause?: unknown }) {
    super(message, options);
    this.name = "DataSourceError";
  }
}
