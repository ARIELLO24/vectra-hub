import { buildLeaderboard } from "@/features/leaderboard/ranking";
import { DEMO_PLAYERS, FIXTURE_REFERENCE_DATE } from "@/mocks/fixtures";
import type { PublicPlayer } from "@/types/vectra";
import { DataSourceError, type VectraDataProvider } from "./provider";

/**
 * Cenários para testar os estados da interface sem dados reais:
 * - "normal": fixtures completas
 * - "empty": nenhum jogador (estado vazio)
 * - "error": toda leitura falha (estado de erro)
 */
export type MockScenario = "normal" | "empty" | "error";

export function createMockProvider(
  scenario: MockScenario = "normal",
  players: readonly PublicPlayer[] = DEMO_PLAYERS,
): VectraDataProvider {
  const data = scenario === "empty" ? [] : players;
  const fail = () => {
    if (scenario === "error") throw new DataSourceError("Falha simulada da fonte de dados (cenário de demonstração).");
  };

  return {
    source: { kind: "mock", isDemo: true },

    async getLeaderboard(query) {
      fail();
      return buildLeaderboard(data, query, FIXTURE_REFERENCE_DATE);
    },

    async getPlayer(robloxUserId) {
      fail();
      return data.find((p) => p.robloxUserId === robloxUserId) ?? null;
    },

    async getOverview() {
      fail();
      let matchParticipations = 0;
      let totalKills = 0;
      for (const p of data) {
        matchParticipations += p.pvp.matches + p.bots.matches;
        totalKills += p.pvp.kills + p.bots.kills;
      }
      return {
        rankedPlayers: data.length,
        matchParticipations,
        totalKills,
        updatedAt: FIXTURE_REFERENCE_DATE,
      };
    },
  };
}
