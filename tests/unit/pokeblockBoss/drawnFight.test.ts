import { describe, expect, it } from "vitest";
import type { ReachedStrength } from "../../../src/estimates/model/interfaces/reachedStrength";
import type { OwnedPokemon } from "../../../src/game/save/model/interfaces/ownedPokemon";
import type { Attacker } from "../../../src/pokeblockBoss/logic/attackers/model/interfaces/attacker";
import type { DayBoss } from "../../../src/pokeblockBoss/logic/boss/model/interfaces/dayBoss";
import { estimateDay } from "../../../src/pokeblockBoss/logic/dayEstimate";
import { ATTACKS_PER_SECOND } from "../../../src/pokeblockBoss/logic/fight/attackRate";
import { DrawnFight } from "../../../src/pokeblockBoss/logic/fight/drawnFight";
import { RandomNumbers } from "../../../src/random/randomNumbers";
import { createOwnedPokemon } from "../madeUp/ownedPokemon";
import { PATIENT } from "../madeUp/patientPortions";
import { MAGIKARP, SNORLAX } from "../madeUp/pokemonIds";
import { createStrongPokemon } from "../madeUp/strongPokemon";
import { ALL_TASTES, ATTACK_TASTE } from "./items";
import { createMadeUpAttacker, createMadeUpBoss } from "./madeUpFight";

const FIGHTS: number = 400;
const DURATION: number = 150;
const MANY_HIT_POINTS: number = 1_000_000;

/** How many bars the team empties in each fight. */
function fightOften(team: readonly Attacker[], boss: DayBoss): number[] {
  const random: RandomNumbers = new RandomNumbers(1);

  return Array.from({ length: FIGHTS }, () => new DrawnFight(team, boss, random).run());
}

describe("DrawnFight", () => {
  it("counts the bars that are empty when the time is up, about when the mean damage says so", () => {
    const dealt: number = 10 * ATTACKS_PER_SECOND * DURATION;
    const team: Attacker[] = [createMadeUpAttacker()];

    expect(new Set(fightOften(team, createMadeUpBoss({ bars: [dealt * 0.8, MANY_HIT_POINTS] })))).toEqual(new Set([1]));
    expect(new Set(fightOften(team, createMadeUpBoss({ bars: [dealt * 1.2, MANY_HIT_POINTS] })))).toEqual(new Set([0]));
  });

  it("never counts the last bar as emptied, as the game does", () => {
    expect(
      new Set(fightOften([createMadeUpAttacker({ damage: 10_000 })], createMadeUpBoss({ bars: [100, 100] }))),
    ).toEqual(new Set([1]));
  });

  it("is over as soon as nobody stands any more", () => {
    const boss: DayBoss = createMadeUpBoss({ bars: [250, MANY_HIT_POINTS] });

    // The boss strikes every 5 seconds, and 400 of 1000 HP are enough three times. By then about 170 damage is dealt.
    expect(new Set(fightOften([createMadeUpAttacker({ harm: 400 })], boss))).toEqual(new Set([0]));
    expect(new Set(fightOften([createMadeUpAttacker()], boss))).toEqual(new Set([1]));
  });

  it("lets a strike on all hit everyone, and another one only one of them", () => {
    const team: Attacker[] = Array.from({ length: 5 }, () => createMadeUpAttacker({ harm: 1200 }));
    // The five deal about 300 before the first strike, and about 800 when each strike takes only one of them.
    const bars: readonly number[] = [500, MANY_HIT_POINTS];

    expect(new Set(fightOften(team, createMadeUpBoss({ bars, hitsAll: true })))).toEqual(new Set([0]));
    expect(new Set(fightOften(team, createMadeUpBoss({ bars })))).toEqual(new Set([1]));
  });
});

describe("estimateDay", () => {
  const choice: { bossId: number; item: string } = { bossId: SNORLAX, item: ATTACK_TASTE };
  const team: OwnedPokemon[] = createStrongPokemon().slice(0, 10);

  it("tells the level or the rank that the boss reaches, higher for a stronger team, and the same again", async () => {
    const reached: ReachedStrength = await estimateDay(choice, team, PATIENT);
    const best: ReachedStrength = await estimateDay(
      choice,
      team.map((pokemon: OwnedPokemon) => ({ ...pokemon, rank: 5 })),
      PATIENT,
    );

    expect(reached.level).toBe(100);
    expect(best.rank).toBeGreaterThan(reached.rank);
    expect(await estimateDay(choice, team, PATIENT)).toEqual(reached);
  });

  it("tells the level that the boss begins with when the team empties nothing", async () => {
    const weak: OwnedPokemon[] = [createOwnedPokemon(MAGIKARP, { level: 5 })];

    expect(await estimateDay(choice, weak, PATIENT)).toMatchObject({ level: 50, rank: 0 });
    expect(await estimateDay({ ...choice, item: ALL_TASTES }, weak, PATIENT)).toMatchObject({ level: 50, rank: 0 });
  });

  it("fails for a boss that the data doesn't know, and names it", async () => {
    await expect(estimateDay({ ...choice, bossId: MAGIKARP }, team, PATIENT)).rejects.toThrow(String(MAGIKARP));
  });
});
