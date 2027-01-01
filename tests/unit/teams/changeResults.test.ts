import { describe, expect, it } from "vitest";
import { UNDERGROUND_FIGHT } from "../../../src/fights/fightKinds";
import { ChangeResults } from "../../../src/teams/logic/changeResults";
import type { Raider } from "../../../src/teams/logic/model/interfaces/raider";
import type { TeamChange } from "../../../src/teams/logic/model/interfaces/teamChange";
import { toRaider } from "../../../src/teams/logic/raiders";
import { createOwnedPokemon } from "../madeUp/ownedPokemon";
import { GARCHOMP, METAGROSS, PIKACHU, SNORLAX } from "../madeUp/pokemonIds";

const TRIES: number = 2;
const NEEDED: Raider = toRaider(createOwnedPokemon(GARCHOMP), UNDERGROUND_FIGHT);
const SPARE: Raider = toRaider(createOwnedPokemon(PIKACHU), UNDERGROUND_FIGHT);
const GOOD: Raider = toRaider(createOwnedPokemon(METAGROSS), UNDERGROUND_FIGHT);
const BAD: Raider = toRaider(createOwnedPokemon(SNORLAX), UNDERGROUND_FIGHT);

/** One of which each try was worth so much. */
function createChange(leaving: Raider, joining: Raider, worth: number): TeamChange {
  return { leaving, joining, triedTeam: { team: [joining], tries: TRIES, worth: worth * TRIES } };
}

describe("ChangeResults", () => {
  const lucky: TeamChange = createChange(NEEDED, BAD, 5);
  const changes: TeamChange[] = [
    createChange(NEEDED, GOOD, 3),
    lucky,
    createChange(SPARE, GOOD, 9),
    createChange(SPARE, BAD, 3),
  ];
  const results: ChangeResults = new ChangeResults(changes);

  it("expects of a team what the other changes with the same two show", () => {
    results.noteExpectedWorths();

    // All together are worth 5 on average, those without the needed one 4, and those with the bad one 4.
    expect(lucky.triedTeam.expectedWorth).toBeCloseTo(4 + 4 - 5);
  });

  it("puts those first without whom the team does worst", () => {
    expect(results.sortByNeed([SPARE, NEEDED])).toEqual([NEEDED, SPARE]);
  });
});
