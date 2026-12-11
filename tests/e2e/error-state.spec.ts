import { expect, test } from "@playwright/test";

// Servidor com VECTRA_MOCK_SCENARIO=error: toda leitura da fonte de dados falha.
test.describe("estado de erro", () => {
  test("ranking mostra erro com ação de tentar de novo", async ({ page }) => {
    await page.goto("/leaderboard");
    const alert = page.getByRole("alert").filter({ hasText: "Erro" });
    await expect(alert).toContainText("Não foi possível carregar o ranking");
    await expect(alert.getByRole("button", { name: "Tentar de novo" })).toBeVisible();
    // Sem detalhes internos na tela.
    await expect(page.getByText(/Falha simulada/)).toHaveCount(0);
  });

  test("perfil mostra erro", async ({ page }) => {
    await page.goto("/players/9100000001");
    await expect(page.getByRole("alert").filter({ hasText: "Erro" })).toContainText("Não foi possível carregar o perfil");
  });

  test("API responde 503 sem detalhes", async ({ request }) => {
    const res = await request.get("/api/leaderboard");
    expect(res.status()).toBe(503);
    expect(await res.json()).toEqual({ error: "unavailable" });
  });
});
