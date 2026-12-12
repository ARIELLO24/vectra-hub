import { expect, expectNoHorizontalOverflow, test } from "./fixtures";

test("abre o histórico global e identifica a fonte de demonstração", async ({ page, isMobile }) => {
  await page.goto("/");
  if (isMobile) await page.getByLabel("Menu", { exact: true }).click();
  await page.getByRole("link", { name: "Partidas", exact: true }).click();
  await expect(page).toHaveURL(/\/matches$/);
  await expect(page.getByRole("heading", { name: "Histórico global de partidas" })).toBeVisible();
  await expect(page.getByText("O histórico global está disponível com a fonte de dados do Roblox.")).toBeVisible();
  await expectNoHorizontalOverflow(page);
});
