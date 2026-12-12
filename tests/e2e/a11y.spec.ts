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

  for (const path of PAGES) {
    test(`estrutura para leitor de tela: ${path}`, async ({ page }) => {
      await page.goto(path);
      // Um de cada marco principal, para navegar por regiões.
      await expect(page.getByRole("banner")).toHaveCount(1);
      await expect(page.getByRole("main")).toHaveCount(1);
      await expect(page.getByRole("contentinfo")).toHaveCount(1);
      // Títulos sem pular nível (h1 → h3 sem h2 confunde a navegação por títulos).
      const levels = await page
        .locator("main h1, main h2, main h3, main h4, main h5, main h6")
        .evaluateAll((els) => els.filter((el) => el.getClientRects().length > 0).map((el) => Number(el.tagName[1])));
      expect(levels[0]).toBe(1);
      for (let i = 1; i < levels.length; i++) expect(levels[i] - levels[i - 1]).toBeLessThanOrEqual(1);
      // Todo link e botão visível tem nome acessível.
      const unnamed = await page.locator("a:visible, button:visible").evaluateAll((els) =>
        els.filter((el) => !(el.getAttribute("aria-label") || el.textContent || "").trim()).map((el) => el.outerHTML.slice(0, 80)),
      );
      expect(unnamed).toEqual([]);
    });

    test(`teclado percorre a página com foco visível: ${path}`, async ({ page, isMobile }) => {
      test.skip(isMobile, "teclado físico só no desktop");
      await page.goto(path);
      let visited = 0;
      for (let i = 0; i < 40; i++) {
        await page.keyboard.press("Tab");
        const info = await page.evaluate(() => {
          const el = document.activeElement as HTMLElement | null;
          if (!el || el === document.body) return null;
          const s = getComputedStyle(el);
          const r = el.getBoundingClientRect();
          const again = el.dataset.kbSeen === "1";
          el.dataset.kbSeen = "1";
          return {
            again,
            key: el.outerHTML.slice(0, 120),
            focusRing: (s.outlineStyle !== "none" && parseFloat(s.outlineWidth) > 0) || s.boxShadow !== "none",
            onScreen: r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < window.innerHeight,
          };
        });
        if (!info) break; // saiu do documento: não há armadilha de foco
        expect(info.focusRing, `sem indicador de foco: ${info.key}`).toBe(true);
        expect(info.onScreen, `foco fora da tela: ${info.key}`).toBe(true);
        if (info.again) break; // deu a volta
        visited++;
      }
      expect(visited).toBeGreaterThan(3);
    });
  }

  test("o logo tem nome acessível que começa pelo texto visível", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("banner").getByRole("link", { name: "VECTRA Hub, página inicial" })).toBeVisible();
  });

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
