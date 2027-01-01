import { describe, expect, it } from "vitest";
import type { FightOrder } from "../../../src/bossFights/model/interfaces/fightOrder";
import type { FightOutcome } from "../../../src/bossFights/model/interfaces/fightOutcome";
import { OwnFights } from "../../../src/bossFights/ownFights";
import type { OwnedPokemon } from "../../../src/game/save/model/interfaces/ownedPokemon";
import { Portions } from "../../../src/pacing/portions";
import { createBossTask } from "../madeUp/bossTask";
import { PAGE_FIGHTS } from "../madeUp/patientPortions";
import { createStrongTeam } from "../madeUp/strongPokemon";

const TEAM: readonly OwnedPokemon[] = createStrongTeam();
const ORDER: FightOrder = { setup: createBossTask(), team: TEAM, seed: 5, from: 0, to: 30 };
const OTHER_TEAM: FightOrder = { ...ORDER, team: TEAM.slice(0, 2) };

/** Pauses before every single fight. */
class HastyPortions extends Portions {
  override isUsedUp(): boolean {
    return true;
  }
}

describe("OwnFights", () => {
  it("has the outcomes of every order in the order of their places", async () => {
    const [whole = [], rest = []]: FightOutcome[][] = await PAGE_FIGHTS.run([ORDER, { ...ORDER, from: 10 }]);

    expect(whole).toHaveLength(ORDER.to);
    expect(rest).toEqual(whole.slice(10));
  });

  it("doesn't mix up two teams that fight by turns", async () => {
    const hasty: OwnFights = new OwnFights(new HastyPortions(new AbortController().signal));
    const byTurns: FightOutcome[][][] = await Promise.all([hasty.run([ORDER]), hasty.run([OTHER_TEAM])]);

    expect(byTurns.flat()).toEqual(await PAGE_FIGHTS.run([ORDER, OTHER_TEAM]));
  });

  it("ends with the work that it is for", async () => {
    const closing: AbortController = new AbortController();
    const work: Promise<FightOutcome[][]> = new OwnFights(new HastyPortions(closing.signal)).run([ORDER]);
    closing.abort();

    await expect(work).rejects.toThrow();
  });
});
