import type { Mock } from "vitest";
import { describe, expect, it, vi } from "vitest";
import type { OwnedPokemon } from "../../../../src/game/save/model/interfaces/ownedPokemon";
import { comparePicks } from "../../../../src/underground/logic/recommendation/comparedPicks";
import { PickState } from "../../../../src/picks/model/enums/pickState";
import type { TeamAdvice } from "../../../../src/underground/logic/recommendation/model/interfaces/teamAdvice";
import { createOwnedPokemon } from "../../madeUp/ownedPokemon";
import { GARCHOMP, PIKACHU, VENUSAUR } from "../../madeUp/pokemonIds";
import { createTeamAdvice } from "../../madeUp/teamAdvice";

const { Followed, Replaced, Missing }: typeof PickState = PickState;
const TEAM: readonly OwnedPokemon[] = [GARCHOMP, PIKACHU, VENUSAUR].map((id: number, index: number) =>
  createOwnedPokemon(id, { uid: "abc".charAt(index) }),
);

const SHINY_VENUSAUR: OwnedPokemon = createOwnedPokemon(VENUSAUR, { shiny: true });
const EQUAL_COPY: OwnedPokemon = createOwnedPokemon(GARCHOMP);
const SHINY_TWIN: OwnedPokemon = createOwnedPokemon(GARCHOMP, { shiny: true });
const COPY_WITH_TASTE: OwnedPokemon = createOwnedPokemon(GARCHOMP, {
  taste: { raised: new Map([["spa", 12.5]]), disliked: "atk" },
});
const SHINY_COPY_WITH_TASTE: OwnedPokemon = { ...COPY_WITH_TASTE, uid: "shiny with taste", shiny: true };
/** The shiny one stands before the plain one. */
const TEAM_WITH_TWINS: readonly OwnedPokemon[] = [
  createOwnedPokemon(PIKACHU, { uid: "a" }),
  createOwnedPokemon(GARCHOMP, { uid: "b", shiny: true }),
  createOwnedPokemon(GARCHOMP, { uid: "c" }),
];
/** What was caught after the last look at the save is not among them, such as `x` in the tests. */
const OWNED: readonly OwnedPokemon[] = [EQUAL_COPY, SHINY_TWIN, COPY_WITH_TASTE, SHINY_VENUSAUR, SHINY_COPY_WITH_TASTE];

function createAdvice(start: number, team: readonly OwnedPokemon[] = TEAM): TeamAdvice {
  return createTeamAdvice({ team, floors: { start, lowestFall: 150, highestFall: 200 } });
}

function compareTeam(
  pickedUids: readonly string[],
  team: readonly OwnedPokemon[] = TEAM,
): readonly PickState[] | undefined {
  return comparePicks(createAdvice(50, team), pickedUids, [...OWNED, ...team], 50)?.members;
}

function compareStart(recommended: number, chosen: number | undefined): PickState | undefined {
  return comparePicks(createAdvice(recommended), ["a"], OWNED, chosen)?.start;
}

describe("the recommended team, compared with the picked one", () => {
  it.each([
    ["all three", ["a", "b", "c"], [Followed, Followed, Followed]],
    ["all three in another order", ["c", "a", "b"], [Followed, Followed, Followed]],
    ["only the first", ["a"], [Followed, Missing, Missing]],
    ["only the last", ["c"], [Missing, Missing, Followed]],
    ["one replaced by another", ["a", "x", "c"], [Followed, Replaced, Followed]],
    ["one replaced and one missing", ["a", "x"], [Followed, Replaced, Missing]],
    ["the last one picked first, and one replaced", ["x", "c"], [Replaced, Missing, Followed]],
    ["none but another one", ["x"], [Replaced, Missing, Missing]],
    ["three others", ["x", "y", "z"], [Replaced, Replaced, Replaced]],
    ["nobody yet", [], [Missing, Missing, Missing]],
  ])("has %s", (_: string, pickedUids: string[], states: PickState[]) => {
    expect(compareTeam(pickedUids)).toEqual(states);
  });

  it.each([
    ["the shiny twin", SHINY_TWIN],
    ["a copy with another taste", COPY_WITH_TASTE],
  ])("takes %s of a recommended Pokémon for another one", (_: string, { uid }: OwnedPokemon) => {
    expect(compareTeam([uid, "b", "c"])).toEqual([Replaced, Followed, Followed]);
  });

  it("takes an equal copy of a recommended Pokémon for that one", () => {
    expect(compareTeam([EQUAL_COPY.uid])).toEqual([Followed, Missing, Missing]);
    expect(compareTeam(["c", "b", EQUAL_COPY.uid])).toEqual([Followed, Followed, Followed]);
  });

  it.each([
    ["alone", [SHINY_VENUSAUR.uid], [Missing, Missing, Replaced]],
    ["with one of no recommended species", ["x", SHINY_VENUSAUR.uid], [Replaced, Missing, Replaced]],
    ["with another copy of a second one", [SHINY_VENUSAUR.uid, SHINY_TWIN.uid], [Replaced, Missing, Replaced]],
    ["with a recommended one", ["a", SHINY_VENUSAUR.uid], [Followed, Missing, Replaced]],
    ["with the recommended one of its species", ["c", SHINY_VENUSAUR.uid], [Replaced, Missing, Followed]],
    [
      "with two of a species of which only one is recommended",
      [SHINY_TWIN.uid, COPY_WITH_TASTE.uid],
      [Replaced, Replaced, Missing],
    ],
  ])(
    "lets another copy stand for the one of its species, in any order: %s",
    (_: string, uids: string[], states: PickState[]) => {
      expect(compareTeam(uids)).toEqual(states);
      expect(compareTeam(uids.toReversed())).toEqual(states);
    },
  );

  it.each([
    ["the plain one", [COPY_WITH_TASTE.uid], [Missing, Missing, Replaced]],
    ["the shiny one", [SHINY_COPY_WITH_TASTE.uid], [Missing, Replaced, Missing]],
    ["both", [COPY_WITH_TASTE.uid, SHINY_COPY_WITH_TASTE.uid], [Missing, Replaced, Replaced]],
    ["the plain one, which is picked as well", ["c", COPY_WITH_TASTE.uid], [Missing, Replaced, Followed]],
    ["the plain one, and one of no recommended species", ["x", COPY_WITH_TASTE.uid], [Replaced, Missing, Replaced]],
  ])(
    "lets another copy of a shiny and a plain twin stand for the one like it, in any order: %s",
    (_: string, uids: string[], states: PickState[]) => {
      expect(compareTeam(uids, TEAM_WITH_TWINS)).toEqual(states);
      expect(compareTeam(uids.toReversed(), TEAM_WITH_TWINS)).toEqual(states);
    },
  );

  it("counts only one of two equal copies as the recommended Pokémon", () => {
    expect(compareTeam(["a", EQUAL_COPY.uid])).toEqual([Followed, Replaced, Missing]);
  });

  it("says nothing when the game shows the team in another way", () => {
    expect(comparePicks(createAdvice(50), undefined, OWNED, 50)).toBeUndefined();
  });
});

describe("the recommended floor, compared with the chosen one", () => {
  it("is followed only when it is the same", () => {
    expect(compareStart(50, 50)).toBe(Followed);
    expect(compareStart(50, 1)).toBe(Missing);
    expect(compareStart(50, 100)).toBe(Missing);
  });

  it("is compared before the first pick too", () => {
    expect(comparePicks(createAdvice(50), [], OWNED, 1)?.start).toBe(Missing);
    expect(comparePicks(createAdvice(50), [], OWNED, 50)?.start).toBe(Followed);
  });

  it("is followed when there is no choice and every run starts on the first floor", () => {
    expect(compareStart(1, undefined)).toBe(Followed);
  });

  it("is not known when there is no choice, although the recommendation is higher, which is logged once", () => {
    const log: Mock<typeof console.warn> = vi.spyOn(console, "warn").mockImplementation(() => undefined);

    expect(compareStart(50, undefined)).toBeUndefined();
    expect(compareStart(75, undefined)).toBeUndefined();
    expect(log).toHaveBeenCalledTimes(1);
    log.mockRestore();
  });
});
