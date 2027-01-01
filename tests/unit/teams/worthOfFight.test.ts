import { describe, expect, it } from "vitest";
import type { FightOutcome } from "../../../src/bossFights/model/interfaces/fightOutcome";
import { rateSpeed, rateSuccess, SUCCESS_OF_SURE_WINNERS } from "../../../src/teams/logic/worthOfFight";

const WIN: FightOutcome = { won: true, teamHealth: 1, bossHealth: 0, time: { paced: 60_000, fixed: 5000 } };
const DEFEAT: FightOutcome = { won: false, teamHealth: 0, bossHealth: 1, time: { paced: 1000, fixed: 0 } };
/** It halves what the game speeds up. */
const PACE: number = 2;

describe("rateSuccess", () => {
  it("is the highest for a team that wins unhurt, and the lowest for one that doesn't scratch the boss", () => {
    expect(rateSuccess(WIN)).toBeCloseTo(1.5);
    expect(rateSuccess(DEFEAT)).toBeCloseTo(-0.5);
  });

  it("puts the closest win above the closest defeat", () => {
    const win: number = rateSuccess({ ...WIN, teamHealth: 0.01 });

    expect(win).toBeGreaterThan(rateSuccess({ ...DEFEAT, bossHealth: 0.01 }) + 0.9);
  });

  it("tells apart who wins healthier, and who gets further in a defeat", () => {
    expect(rateSuccess({ ...WIN, teamHealth: 0.8 })).toBeGreaterThan(rateSuccess({ ...WIN, teamHealth: 0.3 }));
    expect(rateSuccess({ ...DEFEAT, bossHealth: 0.2 })).toBeGreaterThan(rateSuccess({ ...DEFEAT, bossHealth: 0.7 }));
  });

  it("is enough with a win with half of the HP left", () => {
    expect(rateSuccess({ ...WIN, teamHealth: 0.5 })).toBeCloseTo(SUCCESS_OF_SURE_WINNERS);
  });
});

describe("rateSpeed", () => {
  it("is the higher the sooner the fight is won, at the speed of the player", () => {
    expect(rateSpeed(WIN, PACE)).toBe(-35);
    expect(rateSpeed({ ...WIN, time: { paced: 20_000, fixed: 5000 } }, PACE)).toBe(-15);
  });

  it("is the same for every lost fight, and lower than for a long win", () => {
    const lost: number = rateSpeed(DEFEAT, PACE);

    expect(rateSpeed({ ...DEFEAT, time: { paced: 90_000, fixed: 0 } }, PACE)).toBe(lost);
    expect(lost).toBeLessThan(rateSpeed({ ...WIN, time: { paced: 600_000, fixed: 0 } }, PACE));
  });
});
