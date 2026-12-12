import type { PGlite } from "@electric-sql/pglite";
import { beforeAll, describe, expect, it } from "vitest";
import { as, createTestDb, USER_ID, ADMIN_ID } from "./harness";

let db: PGlite;

const stats = (o: Record<string, unknown> = {}) => ({
  points: 1000, matches: 10, wins: 6, rounds_won: 40, kills: 80, deaths: 50, headshots: 20,
  shots: 2000, hits: 500, damage: 9000, weapon_kills: { Rifle: 60, SMG: 20 }, ...o,
});

const player = (id: number, o: Record<string, unknown> = {}) => ({
  roblox_user_id: id,
  display_name: `Jogador ${id}`,
  username: `user${id}`,
  xp: 5000,
  first_seen_at: "2026-11-20T10:00:00Z",
  last_seen_at: "2026-12-10T10:00:00Z",
  profile_revision: "rev-1",
  recent_matches: [{ playedAt: "2026-12-10T09:00:00Z", result: "win" }],
  pvp: stats(),
  bots: stats({ points: 300, matches: 4, wins: 3, kills: 30, headshots: 5 }),
  ranked: { points: 250, peak: 300, matches: 8, wins: 5, losses: 3 },
  ...o,
});

const sync = (payload: unknown) =>
  as(db, "service_role", async () =>
    (await db.query<{ n: number }>("select public.sync_upsert_players($1::jsonb) as n", [JSON.stringify(payload)])).rows[0].n,
  );

const count = async (table: string) =>
  (await db.query<{ n: number }>(`select count(*)::int as n from public.${table}`)).rows[0].n;

beforeAll(async () => {
  db = await createTestDb();
});

describe("public.sync_upsert_players", () => {
  it("grava jogador, estatísticas pvp/bots e Competitivo", async () => {
    expect(await sync([player(1001), player(1002)])).toBe(2);
    expect(await count("players")).toBe(2);
    expect(await count("player_stats")).toBe(4);
    expect(await count("ranked_stats")).toBe(2);
  });

  it("é idempotente: o mesmo payload duas vezes não duplica nada", async () => {
    await sync([player(1001), player(1002)]);
    await sync([player(1001), player(1002)]);
    expect([await count("players"), await count("player_stats"), await count("ranked_stats")]).toEqual([2, 4, 2]);
  });

  it("atualiza valores existentes", async () => {
    await sync([player(1001, { display_name: "Novo nome", xp: 9999, pvp: stats({ points: 1500, wins: 7 }) })]);
    const { rows } = await db.query<{ display_name: string; xp: string; points: string; wins: number }>(`
      select p.display_name, p.xp::text, s.points::text, s.wins
        from public.players p join public.player_stats s on s.player_id = p.id and s.board = 'pvp'
       where p.roblox_user_id = 1001`);
    expect(rows[0]).toEqual({ display_name: "Novo nome", xp: "9999", points: "1500", wins: 7 });
  });

  it("um item inválido desfaz a chamada inteira (nada pela metade)", async () => {
    const before = await count("players");
    await expect(sync([player(2001), player(2002, { pvp: stats({ wins: 99 }) })])).rejects.toThrow();
    expect(await count("players")).toBe(before);
  });

  it("aplica as restrições (histórico com mais de 10, payload que não é array)", async () => {
    const eleven = Array.from({ length: 11 }, () => ({ result: "win" }));
    await expect(sync([player(3001, { recent_matches: eleven })])).rejects.toThrow();
    await expect(sync({ not: "array" })).rejects.toThrow(/array/);
  });

  it("só service_role pode chamar", async () => {
    const payload = JSON.stringify([player(4001)]);
    await expect(as(db, "anon", () => db.query("select public.sync_upsert_players($1::jsonb)", [payload]))).rejects.toThrow(/permission denied/);
    await expect(
      as(db, "authenticated", () => db.query("select public.sync_upsert_players($1::jsonb)", [payload]), USER_ID),
    ).rejects.toThrow(/permission denied/);
    await expect(
      as(db, "authenticated", () => db.query("select public.sync_upsert_players($1::jsonb)", [payload]), ADMIN_ID),
    ).rejects.toThrow(/permission denied/);
  });

  it("sync_runs não é visível para o público", async () => {
    await as(db, "service_role", () =>
      db.exec(`insert into public.sync_runs (started_at, finished_at, status, listed, synced) values (now(), now(), 'ok', 2, 2)`),
    );
    await expect(as(db, "anon", () => db.query("select * from public.sync_runs"))).rejects.toThrow(/permission denied/);
  });
});

describe("privilégios do service_role (menor privilégio)", () => {
  it("pode gravar o que a sincronização usa, mas não mexe em updates nem admin_roles", async () => {
    await expect(as(db, "service_role", () => db.query("select count(*) from public.players"))).resolves.toBeTruthy();
    await expect(as(db, "service_role", () => db.query("select count(*) from public.sync_runs"))).resolves.toBeTruthy();
    await expect(
      as(db, "service_role", () => db.exec(`insert into public.updates (slug, title, summary, body, tag) values ('sr', 'Título', 'Resumo de teste ok', 'x', 'Mapa')`)),
    ).rejects.toThrow(/permission denied/);
    await expect(as(db, "service_role", () => db.query("select * from public.admin_roles"))).rejects.toThrow(/permission denied/);
    await expect(as(db, "service_role", () => db.exec("delete from public.players"))).rejects.toThrow(/permission denied/);
  });
});
