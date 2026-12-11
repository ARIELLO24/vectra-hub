import { expect, expectNoHorizontalOverflow, test } from "./fixtures";

const PAGES = ["/", "/leaderboard", "/leaderboard?board=ranked", "/players/9100000001", "/updates", "/updates/mapa-estacao"];

test.describe("acessibilidade e responsividade", () => {
  for (const path of PAGES) {
    test(`sem rolagem horizontal e com um único h1: ${path}`, async ({ page, consoleErrors }) => {
      await page.goto(path);
      await expect(page.locator("h1")).toHaveCount(1);
      await expectNoHorizontalOverflow(page);
      expect(consoleErrors).toEqual([]);
    });
  }

  test("o primeiro Tab foca o link 'Pular para o conteúdo'", async ({ page, isMobile }) => {
    test.skip(isMobile, "teclado físico só no desktop");
    await page.goto("/");
    await page.keyboard.press("Tab");
    const skip = page.getByRole("link", { name: "Pular para o conteúdo" });
    await expect(skip).toBeFocused();
    await expect(skip).toBeVisible();
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/#conteudo$/);
  });

  test("menu mobile abre, navega e fecha com Esc", async ({ page, isMobile }) => {
    test.skip(!isMobile, "só no mobile");
    await page.goto("/");
    const toggle = page.getByLabel("Menu", { exact: true });
    const mobileNav = page.getByRole("navigation", { name: "Menu principal (mobile)" });
    await expect(mobileNav).toBeHidden();

    await toggle.click();
    await expect(mobileNav).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(mobileNav).toBeHidden();

    await toggle.click();
    await mobileNav.getByRole("link", { name: "Atualizações" }).click();
    await expect(page).toHaveURL(/\/updates$/);
    await expect(mobileNav).toBeHidden();
  });

  test("respeita prefers-reduced-motion", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");
    const duration = await page
      .getByRole("heading", { level: 1 })
      .evaluate((el) => parseFloat(getComputedStyle(el).animationDuration));
    expect(duration).toBeLessThan(0.01);
  });
});
