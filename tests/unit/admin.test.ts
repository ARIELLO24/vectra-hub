import { describe, expect, it } from "vitest";
import { resolveAdminState, safeAdminRedirect } from "@/lib/auth/admin-state";
import { createRateLimiter } from "@/lib/rate-limit";
import { parseUpdateForm, rowToUpdate, splitParagraphs } from "@/lib/validation/update";

describe("resolveAdminState", () => {
  it("sem Supabase configurado", () => {
    expect(resolveAdminState({ configured: false, claims: { sub: "x" }, hasAdminRole: true })).toEqual({ kind: "not-configured" });
  });

  it("sem sessão válida", () => {
    expect(resolveAdminState({ configured: true, claims: null, hasAdminRole: false }).kind).toBe("anonymous");
    expect(resolveAdminState({ configured: true, claims: { sub: "" }, hasAdminRole: true }).kind).toBe("anonymous");
    expect(resolveAdminState({ configured: true, claims: { sub: 123 }, hasAdminRole: true }).kind).toBe("anonymous");
  });

  it("logado sem linha em admin_roles não é admin", () => {
    expect(resolveAdminState({ configured: true, claims: { sub: "u1", email: "a@b.c" }, hasAdminRole: false })).toEqual({
      kind: "forbidden",
      email: "a@b.c",
    });
  });

  it("admin", () => {
    expect(resolveAdminState({ configured: true, claims: { sub: "u1" }, hasAdminRole: true })).toEqual({
      kind: "admin",
      userId: "u1",
      email: null,
    });
  });
});

describe("safeAdminRedirect", () => {
  it.each(["/admin", "/admin/updates/new", "/admin/updates/0b7c-12"])("aceita %s", (path) => {
    expect(safeAdminRedirect(path)).toBe(path);
  });

  it.each([
    null,
    "",
    "/",
    "//evil.com",
    "https://evil.com/admin",
    "/admin//evil.com",
    "/\\evil.com",
    "/admin@evil.com",
    "/administrador",
    "/admin?x=https://evil.com",
    "/leaderboard",
    "javascript:alert(1)",
  ])("recusa %j", (path) => {
    expect(safeAdminRedirect(path)).toBe("/admin");
  });
});

describe("createRateLimiter", () => {
  it("bloqueia depois do limite e libera na janela seguinte", () => {
    const limiter = createRateLimiter({ limit: 2, windowMs: 1000 });
    expect(limiter.check("k", 0)).toBe(true);
    expect(limiter.check("k", 10)).toBe(true);
    expect(limiter.check("k", 20)).toBe(false);
    expect(limiter.check("outra", 20)).toBe(true);
    expect(limiter.check("k", 1000)).toBe(true);
  });
});

function form(values: Record<string, string>) {
  const fd = new FormData();
  for (const [k, v] of Object.entries(values)) fd.set(k, v);
  return fd;
}

const valid = {
  slug: "novo-mapa",
  title: "Novo mapa",
  summary: "Um resumo com tamanho suficiente.",
  body: "Primeiro parágrafo.\n\nSegundo.",
  tag: "Mapa",
};

describe("parseUpdateForm", () => {
  it("aceita e normaliza um formulário válido", () => {
    const r = parseUpdateForm(form({ ...valid, slug: "  Novo-Mapa ", title: "  Novo mapa  " }));
    expect(r.success && r.data).toEqual({ ...valid, slug: "novo-mapa", title: "Novo mapa" });
  });

  it.each([
    ["slug", "com espaço"],
    ["slug", "acentuação"],
    ["slug", "-comeca-com-hifen"],
    ["slug", "a".repeat(81)],
    ["title", "ab"],
    ["summary", "curto"],
    ["body", "   "],
    ["tag", "Outra"],
  ])("rejeita %s = %j", (field, value) => {
    const r = parseUpdateForm(form({ ...valid, [field]: value }));
    expect(r.success).toBe(false);
  });

  it("rejeita campos ausentes", () => {
    expect(parseUpdateForm(new FormData()).success).toBe(false);
  });
});

describe("conteúdo vindo do banco", () => {
  it("divide parágrafos por linha em branco (inclusive CRLF)", () => {
    expect(splitParagraphs("A\r\n\r\nB\n  \nC\nainda C\n\n\n")).toEqual(["A", "B", "C\nainda C"]);
  });

  it("converte a linha do banco no formato da página", () => {
    const update = rowToUpdate({
      id: "8f9f1c9e-4b3a-4c1e-9a7e-0d3c2b1a0f9e",
      slug: "x",
      title: "T",
      summary: "S",
      body: "P1\n\nP2",
      tag: "Armas",
      status: "published",
      published_at: "2026-12-12T15:00:00+00:00",
      updated_at: "2026-12-13T00:00:00+00:00",
    });
    expect(update).toMatchObject({ date: "2026-12-12", body: ["P1", "P2"], published: true });
  });
});
