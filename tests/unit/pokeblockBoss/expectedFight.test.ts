import { describe, expect, it } from "vitest";
import type { Attacker } from "../../../src/pokeblockBoss/logic/attackers/model/interfaces/attacker";
import type { DayBoss } from "../../../src/pokeblockBoss/logic/boss/model/interfaces/dayBoss";
import { ATTACKS_PER_SECOND } from "../../../src/pokeblockBoss/logic/fight/attackRate";
import { calculateProgress } from "../../../src/pokeblockBoss/logic/fight/expectedFight";
import { calculateChanceOfStanding } from "../../../src/pokeblockBoss/logic/fight/standing";
import { createMadeUpAttacker, createMadeUpBoss } from "./madeUpFight";

const DURATION: number = 150;

/** Two bars, of which the second one is never emptied. */
function createBoss({ hitsAll = false, firstBar = 1000 }: { hitsAll?: boolean; firstBar?: number } = {}): DayBoss {
  return createMadeUpBoss({ bars: [firstBar, 1_000_000], hitsAll });
}

describe("calculateProgress", () => {
  it("counts the bars that a team empties, when nobody faints", () => {
    const dealt: number = 10 * ATTACKS_PER_SECOND * DURATION;

    expect(calculateProgress([createMadeUpAttacker()], createBoss({ firstBar: 10_000 }))).toBeCloseTo(dealt / 10_000);
    expect(calculateProgress([createMadeUpAttacker()], createBoss())).toBeCloseTo(1 + (dealt - 1000) / 1_000_000);
  });

  it("goes on counting behind the last bar, so that the stronger of two teams still counts more", () => {
    const boss: DayBoss = createBoss();
    const strong: number = calculateProgress([createMadeUpAttacker({ damage: 100_000 })], boss);

    expect(strong).toBeGreaterThan(2);
    expect(calculateProgress([createMadeUpAttacker({ damage: 200_000 })], boss)).toBeGreaterThan(strong);
  });

  it("counts for less who faints early", () => {
    const boss: DayBoss = createBoss({ firstBar: 1_000_000 });
    const lasting: number = calculateProgress([createMadeUpAttacker()], boss);
    const fainting: number = calculateProgress([createMadeUpAttacker({ harm: 100 })], boss);

    // Ten strikes of 100, one every five seconds, are a third of the fight.
    expect(fainting / lasting).toBeGreaterThan(0.3);
    expect(fainting / lasting).toBeLessThan(0.4);
  });

  it("shares the strikes among those who stand, unless they hit everyone", () => {
    const team: Attacker[] = [createMadeUpAttacker({ harm: 100 }), createMadeUpAttacker({ harm: 100 })];
    const single: number = calculateProgress(team, createBoss({ firstBar: 1_000_000 }));
    const all: number = calculateProgress(team, createBoss({ firstBar: 1_000_000, hitsAll: true }));

    expect(single).toBeGreaterThan(all * 1.3);
  });
});

describe("ATTACKS_PER_SECOND", () => {
  it("counts the usual attacks and what the special ones are worth", () => {
    // Without the pauses: one in 1.1 seconds, and three more in every 12.
    const withoutPauses: number = 1 / 1.1 + 3 / 12;

    expect(ATTACKS_PER_SECOND).toBeLessThan(withoutPauses);
    expect(ATTACKS_PER_SECOND).toBeGreaterThan(withoutPauses * 0.95);
  });
});

describe("calculateChanceOfStanding", () => {
  it("is certain without harm, even when the harm is what it can take, and small far beyond that", () => {
    expect(calculateChanceOfStanding(100, 0, 0)).toBe(1);
    expect(calculateChanceOfStanding(100, 100, 25)).toBe(0.5);
    expect(calculateChanceOfStanding(100, 150, 25)).toBeLessThan(0.001);
  });
});
