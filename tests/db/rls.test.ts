import type { PGlite } from "@electric-sql/pglite";
import { beforeAll, describe, expect, it } from "vitest";
import { ADMIN_ID, as, createTestDb, USER_ID } from "./harness";

let db: PGlite;

beforeAll(async () => {
  db = await createTestDb();
  await db.exec(`
    insert into public.seasons (id, name, starts_at, ends_at, status) values ('T1', 'Temporada 1', '2026-11-30', '2027-02-01', 'active');
    insert into public.players (roblox_user_id, display_name, username) values (1001, 'Falcão', 'falcao01');
    insert into public.updates (slug, title, summary, body, tag, status, published_at) values
      ('publicada', 'Publicada', 'Resumo publicado ok', 'Corpo', 'Mapa', 'published', now()),
      ('rascunho', 'Rascunho', 'Resumo do rascunho', 'Corpo', 'Mapa', 'draft', null);
  `);
});

const slugs = async () => (await db.query<{ slug: string }>("select slug from public.updates order by slug")).rows.map((r) => r.slug);
const insertUpdate = (slug: string) =>
  db.exec(`insert into public.updates (slug, title, summary, body, tag) values ('${slug}', 'Nova', 'Resumo da nova ok', 'Corpo', 'Mapa')`);

describe("visitante (anon)", () => {
  it("lê dados públicos do jogo", async () => {
    const rows = await as(db, "anon", async () => (await db.query("select display_name from public.players")).rows);
    expect(rows).toEqual([{ display_name: "Falcão" }]);
  });

  it("vê só atualizações publicadas", async () => {
    expect(await as(db, "anon", slugs)).toEqual(["publicada"]);
  });

  it("não escreve em nada", async () => {
    await expect(as(db, "anon", () => insertUpdate("invasao"))).rejects.toThrow(/permission denied/);
    await expect(as(db, "anon", () => db.exec("update public.players set xp = 999999"))).rejects.toThrow(/permission denied/);
    await expect(as(db, "anon", () => db.exec("delete from public.updates"))).rejects.toThrow(/permission denied/);
  });

  it("não lê admin_roles", async () => {
    await expect(as(db, "anon", () => db.query("select * from public.admin_roles"))).rejects.toThrow(/permission denied/);
  });
});

describe("usuário logado sem permissão", () => {
  it("vê só publicadas e não cria, edita nem apaga", async () => {
    expect(await as(db, "authenticated", slugs, USER_ID)).toEqual(["publicada"]);
    await expect(as(db, "authenticated", () => insertUpdate("tentativa"), USER_ID)).rejects.toThrow(/row-level security/);

    // UPDATE/DELETE bloqueados pelo RLS não dão erro: simplesmente não afetam nenhuma linha.
    await as(db, "authenticated", () => db.exec("update public.updates set title = 'Hackeado' where slug = 'publicada'"), USER_ID);
    await as(db, "authenticated", () => db.exec("delete from public.updates where slug = 'publicada'"), USER_ID);
    const row = await db.query<{ title: string }>("select title from public.updates where slug = 'publicada'");
    expect(row.rows).toEqual([{ title: "Publicada" }]);
  });

  it("não escreve em dados do jogo", async () => {
    await expect(
      as(db, "authenticated", () => db.exec("update public.players set xp = 1"), USER_ID),
    ).rejects.toThrow(/permission denied/);
  });

  it("não consegue se promover a admin", async () => {
    await expect(
      as(db, "authenticated", () => db.exec(`insert into public.admin_roles (user_id) values ('${USER_ID}')`), USER_ID),
    ).rejects.toThrow(/permission denied/);
    const rows = await as(db, "authenticated", async () => (await db.query("select * from public.admin_roles")).rows, USER_ID);
    expect(rows).toEqual([]); // só enxerga a própria linha, e não tem
  });

  it("não chama a função de autorização com outro usuário", async () => {
    const r = await as(db, "authenticated", async () => (await db.query<{ ok: boolean }>("select private.is_admin() as ok")).rows[0], USER_ID);
    expect(r.ok).toBe(false);
  });
});

describe("admin", () => {
  it("vê rascunhos e faz o ciclo completo", async () => {
    expect(await as(db, "authenticated", slugs, ADMIN_ID)).toEqual(["publicada", "rascunho"]);

    await as(db, "authenticated", () => insertUpdate("do-admin"), ADMIN_ID);
    await as(
      db,
      "authenticated",
      () => db.exec("update public.updates set status = 'published', published_at = now() where slug = 'do-admin'"),
      ADMIN_ID,
    );
    expect(await as(db, "anon", slugs)).toEqual(["do-admin", "publicada"]);

    await as(db, "authenticated", () => db.exec("delete from public.updates where slug = 'do-admin'"), ADMIN_ID);
    expect(await as(db, "anon", slugs)).toEqual(["publicada"]);
  });

  it("vê a própria linha em admin_roles, mas não concede admin a ninguém", async () => {
    const rows = await as(db, "authenticated", async () => (await db.query("select user_id from public.admin_roles")).rows, ADMIN_ID);
    expect(rows).toEqual([{ user_id: ADMIN_ID }]);
    await expect(
      as(db, "authenticated", () => db.exec(`insert into public.admin_roles (user_id) values ('${USER_ID}')`), ADMIN_ID),
    ).rejects.toThrow(/permission denied/);
  });

  it("não escreve em dados do jogo (só a sincronização escreve)", async () => {
    await expect(
      as(db, "authenticated", () => db.exec("update public.players set xp = 1"), ADMIN_ID),
    ).rejects.toThrow(/permission denied/);
  });
});

describe("service_role (sincronização)", () => {
  it("escreve dados do jogo", async () => {
    await as(db, "service_role", () => db.exec("update public.players set xp = 500 where roblox_user_id = 1001"));
    const { rows } = await db.query<{ xp: string }>("select xp::text from public.players where roblox_user_id = 1001");
    expect(rows[0].xp).toBe("500");
  });
});
