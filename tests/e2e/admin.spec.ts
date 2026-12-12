import { expect, test } from "./fixtures";

// Este ambiente não tem Supabase configurado: o painel precisa falhar fechado (sem formulário,
// sem dados, sem acesso) e explicar o motivo. O fluxo logado é coberto pelos testes de RLS
// (tests/db) e pelas regras de acesso (tests/unit/admin.test.ts).
test.describe("painel admin sem Supabase", () => {
  for (const path of ["/admin", "/admin/login", "/admin/updates/new", "/admin/updates/8f9f1c9e-4b3a-4c1e-9a7e-0d3c2b1a0f9e"]) {
    test(`${path} mostra "não configurado" e não expõe formulários`, async ({ page, consoleErrors }) => {
      await page.goto(path);
      await expect(page.getByRole("heading", { name: "Painel não configurado" })).toBeVisible();
      // Nenhum formulário (nem login, nem edição) quando o painel não está configurado.
      await expect(page.locator("form")).toHaveCount(0);
      await expect(page.getByRole("textbox")).toHaveCount(0);
      expect(consoleErrors).toEqual([]);
    });
  }

  test("o painel não é indexado nem aparece na navegação", async ({ page }) => {
    await page.goto("/admin");
    const robots = await page.locator('meta[name="robots"]').evaluateAll((els) => els.map((el) => el.getAttribute("content")));
    expect(robots.some((c) => c?.includes("noindex"))).toBe(true);
    await page.goto("/");
    await expect(page.locator('a[href^="/admin"]')).toHaveCount(0);
  });

  test("/auth/confirm com link inválido volta para o login", async ({ page }) => {
    await page.goto("/auth/confirm?token_hash=abc&type=email&next=//evil.com");
    await expect(page).toHaveURL(/\/admin\/login\?error=link$/);
  });
});

test("/auth/confirm com ?code= (e-mail padrão do Supabase) também cai no login quando inválido", async ({ page }) => {
  await page.goto("/auth/confirm?code=codigo-invalido");
  await expect(page).toHaveURL(/\/admin\/login\?error=link$/);
});
