import { describe, expect, it } from "vitest";
import type { OwnedPokemon } from "../../../src/game/save/model/interfaces/ownedPokemon";
import { describeSwitches, listKeysInUse, switchAllOn } from "../../../src/switches/switchedMoves";
import { createOwnedPokemon } from "../madeUp/ownedPokemon";
import { TYRANITAR } from "../madeUp/pokemonIds";
import { FOUL_PLAY } from "../madeUp/switchedFight";

const ATTACK: string = "crunch";

describe("switchAllOn", () => {
  it("gives the same one with every attack on, and leaves the player's own one as it is", () => {
    const own: OwnedPokemon = createOwnedPokemon(TYRANITAR, { switchedOffMoves: new Set([FOUL_PLAY]) });
    const switched: OwnedPokemon = switchAllOn(own);

    expect(switched).toEqual({ ...own, switchedOffMoves: new Set() });
    expect(listKeysInUse(switched)).toContain(FOUL_PLAY);
    expect(listKeysInUse(own)).not.toContain(FOUL_PLAY);
  });

  it("gives the same object when nothing is off", () => {
    const own: OwnedPokemon = createOwnedPokemon(TYRANITAR);

    expect(switchAllOn(own)).toBe(own);
  });
});

describe("describeSwitches", () => {
  const own: OwnedPokemon = createOwnedPokemon(TYRANITAR, { switchedOffMoves: new Set([FOUL_PLAY, ATTACK]) });

  it("is the same in whatever order the attacks were switched off", () => {
    expect(describeSwitches({ ...own, switchedOffMoves: new Set([ATTACK, FOUL_PLAY]) })).toBe(describeSwitches(own));
  });

  it("differs for other switches, and for another Pokémon with the same ones", () => {
    const others: OwnedPokemon[] = [
      switchAllOn(own),
      { ...own, switchedOffMoves: new Set([ATTACK]) },
      { ...own, uid: "another" },
    ];

    expect(new Set([own, ...others].map(describeSwitches)).size).toBe(others.length + 1);
  });
});
