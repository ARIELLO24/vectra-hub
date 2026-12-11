import { expect, expectNoHorizontalOverflow, test } from "./fixtures";

test.describe("home", () => {
  test("mostra hero, CTA para o Roblox, aviso de demonstração e top 5", async ({ page, consoleErrors }) => {
    await page.goto("/");
    await expect(page).toHaveTitle(/Vectra Hub/);
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Plante.");
    await expect(page.getByTestId("demo-notice")).toContainText("Dados de demonstração");

    const cta = page.getByRole("main").getByRole("link", { name: /Jogar no Roblox/ }).first();
    await expect(cta).toHaveAttribute("href", "https://www.roblox.com/games/112185920234035");
    await expect(cta).toHaveAttribute("target", "_blank");
    await expect(cta).toHaveAttribute("rel", /noopener/);

    const top = page.getByRole("region", { name: "Top 5" }).getByRole("listitem");
    await expect(top).toHaveCount(5);
    await expect(top.first()).toContainText("01");

    await expect(page.getByRole("region", { name: "Novidades" }).getByRole("listitem")).toHaveCount(3);
    await expectNoHorizontalOverflow(page);
    expect(consoleErrors).toEqual([]);
  });

  test("leva ao ranking completo", async ({ page, consoleErrors }) => {
    await page.goto("/");
    await page.getByRole("link", { name: "Ranking completo →" }).click();
    await expect(page).toHaveURL(/\/leaderboard$/);
    await expect(page.getByRole("heading", { level: 1, name: "Ranking" })).toBeVisible();
    expect(consoleErrors).toEqual([]);
  });
});
