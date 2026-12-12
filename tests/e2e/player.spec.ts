import { expect, expectNoHorizontalOverflow, test } from "./fixtures";

test.describe("perfil", () => {
  test("abre o perfil a partir do ranking", async ({ page, consoleErrors }) => {
    await page.goto("/leaderboard");
    const firstPlayer = page.locator("table tbody tr").first().getByRole("link");
    const name = (await firstPlayer.locator("span span").first().textContent())?.trim() ?? "";
    await firstPlayer.click();

    await expect(page).toHaveURL(/\/players\/\d+$/);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(name);
    await expect(page.getByRole("progressbar")).toBeVisible();
    for (const section of ["Estatísticas", "Partidas recentes", "Competitivo", "Armas favoritas"]) {
      await expect(page.getByRole("heading", { level: 2, name: section })).toBeVisible();
    }
    await expect(page.getByText("Perfil do jogador · demonstração")).toBeVisible();
    await expectNoHorizontalOverflow(page);
    expect(consoleErrors).toEqual([]);
  });

  test("id inválido mostra 'não encontrado'", async ({ page }) => {
    await page.goto("/players/abc");
    await expect(page.getByRole("heading", { name: "Jogador não encontrado" })).toBeVisible();
    const robots = await page.locator('meta[name="robots"]').evaluateAll((els) => els.map((el) => el.getAttribute("content")));
    expect(robots.length).toBeGreaterThan(0);
    expect(robots.every((content) => content?.includes("noindex"))).toBe(true);
  });

  test("consulta detalhes e filtra o histórico de partidas", async ({ page }) => {
    await page.goto("/leaderboard");
    await page.locator("table tbody tr").first().getByRole("link").click();
    const history = page.getByRole("region", { name: "Partidas recentes" });
    const firstMatch = history.locator("details").first();
    await expect(firstMatch.locator("summary")).toContainText("Placar");
    await firstMatch.locator("summary").click();
    await expect(firstMatch.getByText("Headshots")).toBeVisible();

    const matches = history.locator("summary");
    const total = await matches.count();
    const withBots = await matches.filter({ hasText: "com bots" }).count();
    const filter = history.getByLabel("Tipo de partida");
    await filter.selectOption("bots");
    await expect(matches).toHaveCount(withBots);
    await filter.selectOption("pvp");
    await expect(matches).toHaveCount(total - withBots);
    await filter.selectOption("all");
    await expect(matches).toHaveCount(total);
    await expectNoHorizontalOverflow(page);
  });

  test("id desconhecido mostra 'não encontrado'", async ({ page }) => {
    await page.goto("/players/123");
    await expect(page.getByRole("heading", { name: "Jogador não encontrado" })).toBeVisible();
  });
});
