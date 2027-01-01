import { describe, expect, it } from "vitest";
import type { OwnedPokemon } from "../../../src/game/save/model/interfaces/ownedPokemon";
import { compareTeam } from "../../../src/picks/comparedTeam";
import { PickState } from "../../../src/picks/model/enums/pickState";
import { createOwnedPokemon } from "../madeUp/ownedPokemon";
import { GARCHOMP, RAYQUAZA } from "../madeUp/pokemonIds";

const TEAM: readonly OwnedPokemon[] = Array.from({ length: 10 }, (_: unknown, place: number) =>
  createOwnedPokemon(GARCHOMP, { shownLevel: 90 + place }),
);
const OTHER: OwnedPokemon = createOwnedPokemon(RAYQUAZA);
const OWNED: readonly OwnedPokemon[] = [...TEAM, OTHER];

function countStates(states: readonly PickState[]): number[] {
  return [PickState.Followed, PickState.Replaced, PickState.Missing].map(
    (wanted: PickState) => states.filter((state: PickState) => state === wanted).length,
  );
}

describe("compareTeam", () => {
  it("has every member of a team of any size missing as long as nobody is picked", () => {
    expect(countStates(compareTeam(TEAM, [], OWNED))).toEqual([0, 0, 10]);
    expect(countStates(compareTeam(TEAM.slice(0, 2), [], OWNED))).toEqual([0, 0, 2]);
    expect(compareTeam([], [], OWNED)).toEqual([]);
  });

  it("has a member replaced for everyone who is picked and not recommended, a friend's Pokémon too", () => {
    const picked: string[] = [...TEAM.slice(0, 3).map(({ uid }: OwnedPokemon) => uid), OTHER.uid, "f:friend:1"];

    expect(countStates(compareTeam(TEAM, picked, OWNED))).toEqual([3, 2, 5]);
  });
});
