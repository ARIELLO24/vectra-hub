import { describe, expect, it } from "vitest";
import { levelFromXp, MAX_LEVEL, rankFromPoints } from "@/lib/game/rules";

// Valores esperados calculados à mão a partir de DataConfig.LevelFromXp e RankConfig.FromPoints (Luau).
describe("levelFromXp (DataConfig.LevelFromXp)", () => {
  it("começa no nível 1", () => {
    expect(levelFromXp(0)).toEqual({ level: 1, current: 0, required: 500 });
    expect(levelFromXp(-50)).toEqual({ level: 1, current: 0, required: 500 });
  });

  it("sobe de nível exatamente no custo (500, depois 650)", () => {
    expect(levelFromXp(499).level).toBe(1);
    expect(levelFromXp(500)).toEqual({ level: 2, current: 0, required: 650 });
    expect(levelFromXp(1149).level).toBe(2);
    expect(levelFromXp(1150)).toEqual({ level: 3, current: 0, required: 800 });
  });

  it("para no nível máximo", () => {
    expect(levelFromXp(Number.MAX_SAFE_INTEGER)).toEqual({ level: MAX_LEVEL, current: 0, required: 0 });
  });
});

describe("rankFromPoints (RankConfig.FromPoints)", () => {
  it("divide cada elo em 3 divisões de 100 pontos", () => {
    expect(rankFromPoints(0).label).toBe("Bronze I");
    expect(rankFromPoints(99).label).toBe("Bronze I");
    expect(rankFromPoints(100).label).toBe("Bronze II");
    expect(rankFromPoints(299)).toMatchObject({ label: "Bronze III", inDivision: 99 });
    expect(rankFromPoints(300).label).toBe("Prata I");
    expect(rankFromPoints(1499).label).toBe("Diamante III");
  });

  it("Lenda não tem divisão", () => {
    expect(rankFromPoints(1500)).toMatchObject({ label: "Lenda", division: null, inDivision: 0, divisionSize: 0 });
    expect(rankFromPoints(2400)).toMatchObject({ label: "Lenda", inDivision: 900 });
  });

  it("trata pontos negativos e fracionários como o jogo", () => {
    expect(rankFromPoints(-10).label).toBe("Bronze I");
    expect(rankFromPoints(100.9).label).toBe("Bronze II");
  });
});
