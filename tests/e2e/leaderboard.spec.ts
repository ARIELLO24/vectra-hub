import { expect, expectNoHorizontalOverflow, test } from "./fixtures";

const rows = (page: import("@playwright/test").Page) => page.locator("table tbody tr");

test.describe("ranking", () => {
  test("abre em Contra bots com 20 linhas e pagina", async ({ page, consoleErrors }) => {
    await page.goto("/leaderboard");
    const tabs = page.getByRole("navigation", { name: "Tipo de ranking" });
    await expect(tabs.getByRole("link").first()).toHaveText("Contra bots");
    await expect(tabs.getByRole("link", { name: "Contra bots" })).toHaveAttribute("aria-current", "page");
    await expect(rows(page)).toHaveCount(20);
    await expect(rows(page).first().locator("td").first()).toHaveText("01");
    await expectNoHorizontalOverflow(page);

    await page.getByRole("link", { name: "Próxima →" }).click();
    await expect(page).toHaveURL(/page=2/);
    await expect(rows(page).first().locator("td").first()).toHaveText("21");
    expect(consoleErrors).toEqual([]);
  });

  test("troca para o Competitivo", async ({ page, consoleErrors }) => {
    await page.goto("/leaderboard");
    await page.getByRole("navigation", { name: "Tipo de ranking" }).getByRole("link", { name: "Competitivo" }).click();
    await expect(page).toHaveURL(/board=ranked/);
    await expect(page.getByRole("link", { name: "Competitivo" })).toHaveAttribute("aria-current", "page");
    await expect(page.getByText(/Pontos de ranque do modo Competitivo/)).toBeVisible();
    expect(await rows(page).count()).toBeGreaterThan(0);
    expect(consoleErrors).toEqual([]);
  });

  test("busca sem acento e mantém a posição real", async ({ page, consoleErrors }) => {
    await page.goto("/leaderboard");
    await page.getByRole("searchbox", { name: "Buscar jogador por nome" }).fill("falcao");
    await page.getByRole("button", { name: "Buscar" }).click();
    await expect(page).toHaveURL(/q=falcao/);
    await expect(rows(page)).toHaveCount(1);
    await expect(rows(page).first()).toContainText("Falcão");
    await expect(page.getByText(/1 resultado para “falcao”/)).toBeVisible();
    expect(consoleErrors).toEqual([]);
  });

  test("mostra estado vazio na busca sem resultado e permite limpar", async ({ page, consoleErrors }) => {
    await page.goto("/leaderboard?q=zzzzzz");
    await expect(page.getByRole("heading", { name: /Nenhum jogador encontrado/ })).toBeVisible();
    await page.getByRole("link", { name: "Limpar busca" }).click();
    await expect(page).toHaveURL(/\/leaderboard$/);
    await expect(rows(page)).toHaveCount(20);
    expect(consoleErrors).toEqual([]);
  });

  test("PvP continua acessível pela aba", async ({ page, consoleErrors }) => {
    await page.goto("/leaderboard");
    await page.getByRole("navigation", { name: "Tipo de ranking" }).getByRole("link", { name: "PvP" }).click();
    await expect(page).toHaveURL(/board=pvp/);
    await expect(page.getByRole("link", { name: "PvP" })).toHaveAttribute("aria-current", "page");
    expect(consoleErrors).toEqual([]);
  });

  test("parâmetros inválidos caem no padrão sem erro", async ({ page, consoleErrors }) => {
    await page.goto("/leaderboard?board=admin&page=-5");
    await expect(page.getByRole("link", { name: "Contra bots" })).toHaveAttribute("aria-current", "page");
    await expect(rows(page)).toHaveCount(20);
    expect(consoleErrors).toEqual([]);
  });
});
