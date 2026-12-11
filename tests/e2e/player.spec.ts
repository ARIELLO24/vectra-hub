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

  test("id desconhecido mostra 'não encontrado'", async ({ page }) => {
    await page.goto("/players/123");
    await expect(page.getByRole("heading", { name: "Jogador não encontrado" })).toBeVisible();
  });
});
