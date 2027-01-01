import { describe, expect, it } from "vitest";
import type { OwnedPokemon } from "../../../src/game/save/model/interfaces/ownedPokemon";
import { exchangeMember } from "../../../src/improvements/logic/memberExchange";
import { createOwnedPokemon } from "../madeUp/ownedPokemon";
import { GARCHOMP, METAGROSS, SNORLAX } from "../madeUp/pokemonIds";

const [FIRST, SECOND, THIRD]: [OwnedPokemon, OwnedPokemon, OwnedPokemon] = [
  createOwnedPokemon(GARCHOMP),
  createOwnedPokemon(METAGROSS),
  createOwnedPokemon(SNORLAX),
];

describe("exchangeMember", () => {
  it("puts the other one in the same place, and leaves the given team as it is", () => {
    const team: readonly OwnedPokemon[] = [FIRST, SECOND];

    expect(exchangeMember(team, FIRST, THIRD)).toEqual([THIRD, SECOND]);
    expect(team).toEqual([FIRST, SECOND]);
  });

  it("knows the one who leaves by the object, not by being the same Pokémon", () => {
    expect(exchangeMember([FIRST, SECOND], { ...FIRST }, THIRD)).toEqual([FIRST, SECOND]);
  });
});
