import type { PGlite } from "@electric-sql/pglite";
import { beforeAll, describe, expect, it } from "vitest";
import { as, createTestDb } from "./harness";

let db: PGlite;

interface Row {
  position: string;
  roblox_user_id: string;
  display_name: string;
  score: string;
  total_count: string;
}

async function board(boardName: string, query = "", limit = 20, offset = 0) {
  const { rows } = await as(db, "anon", () =>
    db.query<Row>(
      `select "position"::text, roblox_user_id::text, display_name, score::text, total_count::text
         from public.leaderboard($1, 'T1', $2, $3, $4)`,
      [boardName, query, limit, offset],
    ),
  );
  return rows;
}

beforeAll(async () => {
  db = await createTestDb();
  await db.exec(`
    insert into public.seasons (id, name, starts_at, ends_at, status) values
      ('T1', 'Temporada 1', '2026-11-30', '2027-02-01', 'active'),
      ('T0', 'Pré-temporada', '2026-10-01', '2026-11-30', 'ended');

    insert into public.players (roblox_user_id, display_name, username) values
      (5, 'Corvo', 'corvo05'),
      (10, 'Falcão', 'falcao10'),
      (20, 'Raposa', 'raposa20'),
      (40, 'Âncora', 'ancora40'),
      (50, 'Só bots', 'sobots50'),
      (60, 'Percent%', 'pct60');

    -- PvP T1: Âncora 900; empate em 500 entre Falcão (5V), Raposa (5V) e Corvo (2V, menor id: só fica
    -- em último se o desempate por vitórias vier antes do id); Percent 100.
    insert into public.player_stats (player_id, season_id, board, points, matches, wins)
    select p.id, 'T1', 'pvp', v.points, v.matches, v.wins
      from (values (40, 900, 10, 0), (10, 500, 10, 5), (20, 500, 10, 5), (5, 500, 10, 2), (60, 100, 3, 1))
           as v(uid, points, matches, wins)
      join public.players p on p.roblox_user_id = v.uid;

    -- Bots: Só bots joga; Corvo tem linha com 0 partidas (não deve aparecer).
    insert into public.player_stats (player_id, season_id, board, points, matches, wins)
    select p.id, 'T1', 'bots', v.points, v.matches, 0
      from (values (50, 300, 4), (5, 0, 0)) as v(uid, points, matches)
      join public.players p on p.roblox_user_id = v.uid;

    -- Outra temporada não pode vazar para T1.
    insert into public.player_stats (player_id, season_id, board, points, matches, wins)
    select id, 'T0', 'pvp', 99999, 1, 1 from public.players where roblox_user_id = 50;

    insert into public.ranked_stats (player_id, season_id, points, peak, matches, wins, losses)
    select id, 'T1', 1200, 1250, 20, 15, 5 from public.players where roblox_user_id = 20;
  `);
});

describe("public.leaderboard", () => {
  it("ordena por pontos, depois vitórias, depois roblox_user_id", async () => {
    const rows = await board("pvp");
    expect(rows.map((r) => [r.position, r.roblox_user_id])).toEqual([
      ["1", "40"],
      ["2", "10"],
      ["3", "20"],
      ["4", "5"],
      ["5", "60"],
    ]);
    expect(rows[0].total_count).toBe("5");
  });

  it("separa tipo de partida e temporada, e ignora quem não jogou", async () => {
    expect((await board("bots")).map((r) => r.display_name)).toEqual(["Só bots"]);
    expect((await board("ranked")).map((r) => [r.display_name, r.score])).toEqual([["Raposa", "1200"]]);
    expect(await board("desconhecido")).toEqual([]);
  });

  it("busca sem acento e mantém a posição real", async () => {
    const rows = await board("pvp", "  FALCAO ");
    expect(rows.map((r) => [r.position, r.display_name, r.total_count])).toEqual([["2", "Falcão", "1"]]);
    expect((await board("pvp", "ancora")).map((r) => r.position)).toEqual(["1"]);
    expect((await board("pvp", "raposa20")).map((r) => r.display_name)).toEqual(["Raposa"]); // @usuário
  });

  it("trata % e _ da busca como texto literal", async () => {
    expect((await board("pvp", "%")).map((r) => r.display_name)).toEqual(["Percent%"]);
    expect(await board("pvp", "_")).toEqual([]);
  });

  it("pagina e limita o tamanho da página", async () => {
    const page2 = await board("pvp", "", 2, 2);
    expect(page2.map((r) => r.position)).toEqual(["3", "4"]);
    expect(page2[0].total_count).toBe("5");
    expect(await board("pvp", "", 1000, 0)).toHaveLength(5); // limite máximo 100 não quebra
    expect((await board("pvp", "", 0, -10)).map((r) => r.position)).toEqual(["1"]); // valores inválidos são corrigidos
  });

  it("funciona para visitante (security invoker respeita RLS de leitura pública)", async () => {
    expect((await board("pvp")).length).toBeGreaterThan(0);
  });
});
