import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import type { DataSourceInfo, LeaderboardQuery } from "@/types/vectra";
import { getDataProvider } from "./index";

// Leituras com cache no servidor ("use cache" + cacheLife). O jogo atualiza os rankings a cada
// ~120 s (DataConfig.RANK_REFRESH), então alguns minutos de cache não escondem nada relevante.
// A sincronização (POST /api/sync) invalida a tag ao gravar dados novos.
export const PLAYERS_CACHE_TAG = "players";

export async function getLeaderboard(query: LeaderboardQuery) {
  "use cache";
  cacheLife("minutes");
  cacheTag(PLAYERS_CACHE_TAG);
  return getDataProvider().getLeaderboard(query);
}

export async function getPlayer(robloxUserId: number) {
  "use cache";
  cacheLife("minutes");
  cacheTag(PLAYERS_CACHE_TAG);
  return getDataProvider().getPlayer(robloxUserId);
}

export async function getOverview() {
  "use cache";
  cacheLife("minutes");
  cacheTag(PLAYERS_CACHE_TAG);
  return getDataProvider().getOverview();
}

export function getDataSourceInfo(): DataSourceInfo {
  return getDataProvider().source;
}
