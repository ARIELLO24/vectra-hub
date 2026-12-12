import type { PGlite } from "@electric-sql/pglite";
import { beforeAll, describe, expect, it } from "vitest";
import { createTestDb } from "./harness";

let db: PGlite;

beforeAll(async () => {
  db = await createTestDb();
  await db.exec(`
    insert into public.seasons (id, name, starts_at, ends_at, status)
      values ('T1', 'Temporada 1', '2026-11-30', '2027-02-01', 'active');
    insert into public.players (roblox_user_id, display_name, username) values (1001, 'Falcão', 'falcao01');
  `);
});

const rejects = (sql: string) => expect(db.exec(sql)).rejects.toThrow();

describe("restrições do esquema", () => {
  it("roblox_user_id é único e positivo", async () => {
    await rejects(`insert into public.players (roblox_user_id, display_name, username) values (1001, 'Outro', 'outro01')`);
    await rejects(`insert into public.players (roblox_user_id, display_name, username) values (0, 'Zero', 'zero01')`);
  });

  it("avatar só aceita https", async () => {
    await rejects(`insert into public.players (roblox_user_id, display_name, username, avatar_url) values (2, 'A', 'aaa', 'http://x')`);
  });

  it("temporada: fim depois do início e no máximo uma ativa", async () => {
    await rejects(`insert into public.seasons (id, name, starts_at, ends_at) values ('T9', 'X', '2027-01-01', '2026-01-01')`);
    await rejects(`insert into public.seasons (id, name, starts_at, ends_at, status) values ('T2', 'X', '2027-02-01', '2027-04-01', 'active')`);
    await rejects(`insert into public.seasons (id, name, starts_at, ends_at) values ('t-1', 'X', '2027-02-01', '2027-04-01')`);
  });

  it("player_stats: único por jogador + temporada + tipo, com números coerentes", async () => {
    const pid = `(select id from public.players where roblox_user_id = 1001)`;
    await db.exec(`insert into public.player_stats (player_id, season_id, board, matches, wins) values (${pid}, 'T1', 'pvp', 10, 5)`);
    await rejects(`insert into public.player_stats (player_id, season_id, board) values (${pid}, 'T1', 'pvp')`);
    await rejects(`insert into public.player_stats (player_id, season_id, board, matches, wins) values (${pid}, 'T1', 'bots', 3, 4)`);
    await rejects(`insert into public.player_stats (player_id, season_id, board, kills, headshots) values (${pid}, 'T1', 'bots', 1, 2)`);
    await rejects(`insert into public.player_stats (player_id, season_id, board) values (${pid}, 'T1', 'ranked')`);
    await rejects(`insert into public.player_stats (player_id, season_id, board, weapon_kills) values (${pid}, 'T1', 'bots', '[1]')`);
    await rejects(`insert into public.player_stats (player_id, season_id, board) values (${pid}, 'T404', 'bots')`);
  });

  it("ranked_stats: pico ≥ pontos e vitórias + derrotas ≤ partidas", async () => {
    const pid = `(select id from public.players where roblox_user_id = 1001)`;
    await rejects(`insert into public.ranked_stats (player_id, season_id, points, peak) values (${pid}, 'T1', 50, 10)`);
    await rejects(`insert into public.ranked_stats (player_id, season_id, matches, wins, losses) values (${pid}, 'T1', 2, 2, 1)`);
  });

  it("temporada com estatísticas não pode ser apagada; jogador apagado leva as estatísticas", async () => {
    await rejects(`delete from public.seasons where id = 'T1'`);
    await db.exec(`insert into public.players (roblox_user_id, display_name, username) values (3003, 'Temp', 'temp03')`);
    await db.exec(`insert into public.player_stats (player_id, season_id, board) select id, 'T1', 'bots' from public.players where roblox_user_id = 3003`);
    await db.exec(`delete from public.players where roblox_user_id = 3003`);
    const left = await db.query(`select count(*)::int as n from public.player_stats s left join public.players p on p.id = s.player_id where p.id is null`);
    expect(left.rows[0]).toEqual({ n: 0 });
  });

  it("atualizações: slug válido e publicado ⇔ data de publicação", async () => {
    const base = `title, summary, body, tag`;
    const vals = `'Título ok', 'Resumo com tamanho ok', 'Corpo', 'Mapa'`;
    await db.exec(`insert into public.updates (slug, ${base}) values ('rascunho-ok', ${vals})`);
    await rejects(`insert into public.updates (slug, ${base}) values ('Slug Inválido', ${vals})`);
    await rejects(`insert into public.updates (slug, ${base}) values ('rascunho-ok', ${vals})`);
    await rejects(`insert into public.updates (slug, ${base}, status) values ('sem-data', ${vals}, 'published')`);
    await rejects(`insert into public.updates (slug, ${base}, published_at) values ('com-data', ${vals}, now())`);
    await rejects(`insert into public.updates (slug, title, summary, body, tag) values ('tag-ruim', 'Título', 'Resumo com tamanho ok', 'Corpo', 'Outra')`);
  });

  it("updated_at muda sozinho na edição", async () => {
    await db.exec(`update public.updates set updated_at = '2000-01-01' where slug = 'rascunho-ok'`);
    const { rows } = await db.query<{ year: number }>(`select extract(year from updated_at)::int as year from public.updates where slug = 'rascunho-ok'`);
    expect(rows[0].year).toBeGreaterThan(2000);
  });
});
