import "server-only";
import { cacheLife } from "next/cache";
import { z } from "zod";
import { ROBLOX_UNIVERSE_ID } from "@/content/site";
import { createOpenCloudClient } from "./open-cloud";

const matchId = z.uuid();
const stat = z.number().int().nonnegative();
const squad = z.enum(["A", "B"]);
const publicMatch = z.object({
  id: matchId,
  finishedAt: z.number().int().positive().max(8_640_000_000_000_000),
  queue: z.string().min(1).max(40),
  map: z.string().max(100).optional(),
  vsBots: z.boolean(),
  winner: squad.optional(),
  score: z.tuple([stat, stat]),
  players: z.array(z.object({
    userId: z.number().int().positive(),
    name: z.string().min(1).max(20),
    squad,
    kills: stat,
    deaths: stat,
    mvp: z.boolean(),
  })).min(1),
});

export type PublicMatch = z.infer<typeof publicMatch>;
const MATCH_PAGE_SIZE = 10;

export async function getPublicMatchPage(pageToken: string) {
  "use cache";
  cacheLife("minutes");

  const apiKey = process.env.ROBLOX_OPEN_CLOUD_API_KEY;
  if (!apiKey) throw new Error("Open Cloud indisponível para o histórico de partidas.");

  const client = createOpenCloudClient({
    apiKey,
    universeId: process.env.ROBLOX_UNIVERSE_ID || ROBLOX_UNIVERSE_ID,
    timeoutMs: 3_000,
    maxRetries: 1,
  });
  const page = await client.listOrderedPage("PublicMatchIndex_v1", { pageSize: MATCH_PAGE_SIZE, pageToken });
  const records = await Promise.all(page.entries.map(async ({ id }) => {
    if (!matchId.safeParse(id).success) return null;
    const entry = await client.getEntry("PublicMatches_v1", id);
    if (!entry) return null;
    const result = publicMatch.parse(entry.value);
    if (result.id !== id) throw new Error("Identificador da partida inconsistente.");
    return result;
  }));
  const matches = records
    .filter((match) => match !== null)
    .sort((a, b) => b.finishedAt - a.finishedAt || a.id.localeCompare(b.id));
  return { matches, nextPageToken: page.nextPageToken };
}
