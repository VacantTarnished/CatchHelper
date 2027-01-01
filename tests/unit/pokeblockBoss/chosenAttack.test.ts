import { describe, expect, it } from "vitest";
import type { Move } from "../../../src/game/data/model/interfaces/move";
import type { OwnedPokemon } from "../../../src/game/save/model/interfaces/ownedPokemon";
import { getMovesInUse } from "../../../src/game/moves/movesInUse";
import { calculateEffect } from "../../../src/game/types/typeEffect";
import { chooseAttack } from "../../../src/pokeblockBoss/logic/attackers/chosenAttack";
import { createOwnedPokemon } from "../madeUp/ownedPokemon";
import { DITTO, GARCHOMP, METAGROSS, PIKACHU, SNORLAX } from "../madeUp/pokemonIds";
import { getTypes } from "../madeUp/speciesValues";

const GASTLY: number = 92;
const PELIPPER: number = 279;

function getAttacks({ species, level, switchedOffMoves }: OwnedPokemon): readonly Move[] {
  return getMovesInUse(species, level, switchedOffMoves).attacks;
}

describe("chooseAttack", () => {
  it("takes the one that is strongest against the types of the boss, with the player's own type and base values", () => {
    const pikachu: OwnedPokemon = createOwnedPokemon(PIKACHU);
    const types: readonly number[] = getTypes(PELIPPER);
    const chosen: Move | undefined = chooseAttack(pikachu, types);

    // Electricity does four times as much to water that flies.
    expect(chosen).toBeDefined();
    expect(calculateEffect(chosen?.type ?? -1, types)).toBe(4);
    expect(pikachu.species.types).toContain(chosen?.type);
  });

  it("passes over an attack that the player has switched off", () => {
    const types: readonly number[] = getTypes(SNORLAX);
    const strongest: Move | undefined = chooseAttack(createOwnedPokemon(GARCHOMP), types);
    const key: string = strongest?.key ?? "";
    const other: Move | undefined = chooseAttack(
      createOwnedPokemon(GARCHOMP, { switchedOffMoves: new Set([key]) }),
      types,
    );

    expect(key).not.toBe("");
    expect(other).toBeDefined();
    expect(other?.key).not.toBe(key);
  });

  it("still takes one when the boss is immune to all of them", () => {
    const gastly: OwnedPokemon = createOwnedPokemon(GASTLY);
    const [ghost]: readonly number[] = getTypes(GASTLY).filter(
      (type: number) => calculateEffect(type, getTypes(SNORLAX)) === 0,
    );
    const onlyGhost: OwnedPokemon = {
      ...gastly,
      switchedOffMoves: new Set(
        getAttacks(gastly)
          .filter(({ type }: Move) => type !== ghost)
          .map(({ key }: Move) => key),
      ),
    };

    expect(ghost).toBeDefined();
    expect(getAttacks(onlyGhost).every(({ type }: Move) => type === ghost)).toBe(true);
    expect(chooseAttack(onlyGhost, getTypes(SNORLAX))?.type).toBe(ghost);
  });

  it("is nothing for a Pokémon without any attack", () => {
    expect(chooseAttack(createOwnedPokemon(DITTO), getTypes(METAGROSS))).toBeUndefined();
  });
});
