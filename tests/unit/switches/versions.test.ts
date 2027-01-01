import { describe, expect, it } from "vitest";
import type { OwnedPokemon } from "../../../src/game/save/model/interfaces/ownedPokemon";
import { switchAllOn } from "../../../src/switches/switchedMoves";
import { takeVersionsFrom } from "../../../src/switches/versions";
import { createOwnedPokemon } from "../madeUp/ownedPokemon";
import { SNORLAX, TYRANITAR, YVELTAL } from "../madeUp/pokemonIds";
import { FOUL_PLAY } from "../madeUp/switchedFight";

describe("takeVersionsFrom", () => {
  it("takes each as the other list has it, in the order of the first, and leaves who isn't there as they are", () => {
    const own: OwnedPokemon = createOwnedPokemon(TYRANITAR, { switchedOffMoves: new Set([FOUL_PLAY]) });
    const stranger: OwnedPokemon = createOwnedPokemon(SNORLAX);
    const [first, second]: OwnedPokemon[] = takeVersionsFrom(
      [createOwnedPokemon(YVELTAL), own],
      [stranger, switchAllOn(own)],
    );

    expect(first).toBe(stranger);
    expect(second).toBe(own);
  });
});
