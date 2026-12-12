import { afterEach, expect, it, vi } from "vitest";
import { getPublicMatchPage } from "@/lib/roblox/public-matches";

vi.mock("next/cache", () => ({ cacheLife: vi.fn() }));

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

it("carrega partidas do índice e expõe somente os campos públicos", async () => {
  const id = "550e8400-e29b-41d4-a716-446655440000";
  const missingId = "550e8400-e29b-41d4-a716-446655440001";
  const finishedAt = 1_800_000_000_000;
  const publicPlayer = { userId: 42, name: "Jogador", squad: "A", kills: 7, deaths: 3, mvp: true };
  const match = { id, finishedAt, queue: "Facas", vsBots: true, winner: "A", score: [25, 20], players: [publicPlayer] };
  vi.stubEnv("ROBLOX_OPEN_CLOUD_API_KEY", "test-read-only-key");
  const fetch = vi.fn(async (input: string) => {
    const url = new URL(input);
    if (url.pathname.includes("/ordered-data-stores/PublicMatchIndex_v1/")) {
      expect(url.searchParams.get("pageToken")).toBe("cursor atual");
      return Response.json({
        orderedDataStoreEntries: [{ id: missingId, value: finishedAt }, { id, value: finishedAt }],
        nextPageToken: "próximo cursor",
      });
    }
    if (url.pathname.endsWith(`/data-stores/PublicMatches_v1/entries/${id}`)) {
      return Response.json({ value: { ...match, players: [{ ...publicPlayer, extra: "privado" }] } });
    }
    return new Response(null, { status: 404 });
  });
  vi.stubGlobal("fetch", fetch);

  await expect(getPublicMatchPage("cursor atual")).resolves.toEqual({ matches: [match], nextPageToken: "próximo cursor" });
  expect(fetch).toHaveBeenCalledTimes(3);
});
