import { expect, expectNoHorizontalOverflow, test } from "./fixtures";

test.describe("atualizações", () => {
  test("lista e abre uma atualização", async ({ page, consoleErrors }) => {
    await page.goto("/updates");
    const items = page.getByRole("main").getByRole("listitem");
    await expect(items).toHaveCount(4);
    const title = (await items.first().locator("a > span").nth(1).locator("span").first().textContent())?.trim() ?? "";
    await items.first().getByRole("link").click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(title);
    await expectNoHorizontalOverflow(page);
    expect(consoleErrors).toEqual([]);
  });

  // Com Cache Components a resposta pode começar com 200 antes do notFound() ser transmitido
  // (docs/ARCHITECTURE.md). O garantido é a tela de "não encontrado" com noindex.
  test("slug inexistente mostra 'não encontrado' com noindex", async ({ page }) => {
    await page.goto("/updates/nao-existe");
    await expect(page.getByRole("heading", { name: "Página não encontrada" })).toBeVisible();
    const robots = await page.locator('meta[name="robots"]').evaluateAll((els) => els.map((el) => el.getAttribute("content")));
    expect(robots.some((content) => content?.includes("noindex"))).toBe(true);
  });
});
