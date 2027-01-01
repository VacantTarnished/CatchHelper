import { describe, expect, it } from "vitest";
import type { PokeblockOpponent } from "../../../src/game/data/bosses/model/interfaces/pokeblockOpponent";
import { POKEBLOCK_FIGHT } from "../../../src/game/data/bosses/pokeblockFight";
import { createDayBoss } from "../../../src/pokeblockBoss/logic/boss/dayBoss";
import type { BossBar } from "../../../src/pokeblockBoss/logic/boss/model/interfaces/bossBar";
import type { BossMove } from "../../../src/pokeblockBoss/logic/boss/model/interfaces/bossMove";
import type { DayBoss } from "../../../src/pokeblockBoss/logic/boss/model/interfaces/dayBoss";
import { GARCHOMP, SNORLAX } from "../madeUp/pokemonIds";
import { ALL_TASTES, ATTACK_TASTE, DEFENSE_TASTE, SPEED_TASTE } from "./items";

/** Its base values add up to 540: 160, 110, 65, 65, 110 and 30. */
const BOSS: number = SNORLAX;

function getBoss(item: string, bossId: number = BOSS): DayBoss {
  const boss: DayBoss | undefined = createDayBoss({ bossId, item });

  if (boss === undefined) {
    throw new Error(`The game's data doesn't know the boss ${bossId} with ${item}.`);
  }

  return boss;
}

describe("createDayBoss", () => {
  it("raises the base values to the same sum for every boss, and one stat by the taste of the day", () => {
    const [first]: readonly BossBar[] = getBoss(ATTACK_TASTE).bars;

    // By hand, for level 50: 110 * 560 / 540 = 114.07, and (114 + 5) * 1.2 = 142.8.
    expect(first).toEqual({
      level: 50,
      rank: 0,
      // (165 + 50 + 10) * 200
      hitPoints: 45_000,
      stats: { attack: 142, defense: 72, specialAttack: 72, specialDefense: 119 },
    });
    expect(getBoss(DEFENSE_TASTE).bars[0]?.stats).toMatchObject({ attack: 119, defense: 86 });
  });

  it("gets stronger with every bar, up to rank X", () => {
    const { bars }: DayBoss = getBoss(ATTACK_TASTE);
    const attacks: number[] = bars.map(({ stats }: BossBar) => stats.attack);

    expect(bars).toHaveLength(POKEBLOCK_FIGHT.bars.length);
    expect(attacks).toEqual(attacks.toSorted((one: number, other: number) => one - other));
    expect((attacks.at(-1) ?? 0) / (attacks[3] ?? 0)).toBeCloseTo(1.15 ** 10, 1);
  });

  it("strikes more often on a day of the taste for speed", () => {
    expect(getBoss(ATTACK_TASTE).timeBetweenStrikes).toBe(5);
    expect(getBoss(SPEED_TASTE).timeBetweenStrikes).toBeCloseTo(5 / 1.2);
  });

  it("likes nothing on a day with all tastes, and has other bars", () => {
    const { bars, timeBetweenStrikes }: DayBoss = getBoss(ALL_TASTES);

    expect(bars[0]?.stats).toEqual({ attack: 119, defense: 72, specialAttack: 72, specialDefense: 119 });
    expect(bars).toHaveLength(POKEBLOCK_FIGHT.barsOfAllTastes.length);
    expect(timeBetweenStrikes).toBe(5);
    // One of the small bars in between.
    expect(bars[2]?.hitPoints).toBeLessThan((bars[1]?.hitPoints ?? 0) / 2);
  });

  it("knows which of its moves hit all", () => {
    expect(
      getBoss(ATTACK_TASTE).moves.map(({ move, hitsAll }: BossMove): [string, boolean] => [move.key, hitsAll]),
    ).toEqual([
      ["body-slam", false],
      ["crunch", false],
      ["earthquake", true],
    ]);
  });

  it("finds everything that the game's data names for the bosses", () => {
    for (const { id, moves } of POKEBLOCK_FIGHT.bosses) {
      const boss: DayBoss = getBoss(ALL_TASTES, id);
      expect(boss.moves.map(({ move }: BossMove) => move.key)).toEqual(moves);
    }

    expect(POKEBLOCK_FIGHT.bosses.map(({ id }: PokeblockOpponent) => id)).toContain(BOSS);
  });

  it.each([
    ["a Pokémon that never is the boss", { bossId: GARCHOMP, item: ATTACK_TASTE }],
    ["a taste that isn't in the data", { bossId: BOSS, item: "taste-salty" }],
    ["a picture whose name every object knows", { bossId: BOSS, item: "constructor" }],
  ])("is nothing for %s", (_: string, choice: { bossId: number; item: string }) => {
    expect(createDayBoss(choice)).toBeUndefined();
  });
});
