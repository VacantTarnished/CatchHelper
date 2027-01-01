import { describe, expect, it } from "vitest";
import type { FightOrder } from "../../../src/bossFights/model/interfaces/fightOrder";
import type { FightOutcome } from "../../../src/bossFights/model/interfaces/fightOutcome";
import type { FightRunner } from "../../../src/bossFights/model/interfaces/fightRunner";
import type { OwnedPokemon } from "../../../src/game/save/model/interfaces/ownedPokemon";
import { isGainEnough, TeamSuccess } from "../../../src/teams/logic/teamSuccess";
import { createBossTask } from "../madeUp/bossTask";
import { createOwnedPokemon } from "../madeUp/ownedPokemon";
import { GARCHOMP, SNORLAX } from "../madeUp/pokemonIds";

const HUNDRED: number = 100;
const TEAM: readonly OwnedPokemon[] = [createOwnedPokemon(SNORLAX)];
const OTHER: readonly OwnedPokemon[] = [createOwnedPokemon(GARCHOMP)];

/** Two teams that win exactly so many of each hundred fights, and how many fights that took. */
function createSuccess(wins: number, winsOfOther: number): { success: TeamSuccess; countFights: () => number } {
  let fought: number = 0;
  const fights: FightRunner = {
    prepare: () => undefined,
    run: (orders: readonly FightOrder[]) =>
      Promise.resolve(
        orders.map(({ team, from, to }: FightOrder) => {
          const ofHundred: number = team[0] === TEAM[0] ? wins : winsOfOther;
          fought += to - from;

          return Array.from({ length: to - from }, (_: unknown, place: number) =>
            createOutcome((from + place) % HUNDRED < ofHundred),
          );
        }),
      ),
  };

  return { success: new TeamSuccess(createBossTask(), fights), countFights: () => fought };
}

function createOutcome(won: boolean): FightOutcome {
  return { won, teamHealth: 0, bossHealth: 0, time: { paced: 0, fixed: 0 } };
}

describe("isGainEnough", () => {
  it("counts exactly 3 points, whatever the chances are, and nothing below", () => {
    const fights: number = 1000;
    const gain: number = 30;

    for (let winsWithout: number = 0; winsWithout <= fights - gain; winsWithout++) {
      expect(isGainEnough(winsWithout + gain, winsWithout, fights)).toBe(true);
      expect(isGainEnough(winsWithout + gain - 1, winsWithout, fights)).toBe(false);
    }
  });
});

describe("TeamSuccess", () => {
  it.each([
    [29, 26, true],
    [28, 26, false],
    [26, 29, false],
  ])(
    "tells whether %d of 100 wins are worth the clicks for who has %d without",
    async (wins: number, without: number, worth: boolean) => {
      expect(await createSuccess(wins, without).success.isWorthSwitching(TEAM, OTHER)).toBe(worth);
    },
  );

  it("needs few fights where one team is clearly better, and fights none twice", async () => {
    const clear: ReturnType<typeof createSuccess> = createSuccess(80, 20);
    const close: ReturnType<typeof createSuccess> = createSuccess(53, 50);
    await clear.success.isWorthSwitching(TEAM, OTHER);
    await close.success.isWorthSwitching(TEAM, OTHER);
    const fightsOfClose: number = close.countFights();
    await close.success.chooseBetter(TEAM, OTHER);

    expect(clear.countFights()).toBeLessThan(fightsOfClose);
    expect(close.countFights()).toBe(fightsOfClose);
  });

  it("leaves nothing to gain for who wins more than 97 of 100", async () => {
    expect(await createSuccess(98, 0).success.leavesNothingToGain(TEAM)).toBe(true);
    expect(await createSuccess(97, 0).success.leavesNothingToGain(TEAM)).toBe(false);
  });

  it("chooses the one that wins more often, and the first of two that are equal", async () => {
    expect(await createSuccess(51, 50).success.chooseBetter(TEAM, OTHER)).toBe(TEAM);
    expect(await createSuccess(50, 51).success.chooseBetter(TEAM, OTHER)).toBe(OTHER);
    expect(await createSuccess(50, 50).success.chooseBetter(TEAM, OTHER)).toBe(TEAM);
  });
});
