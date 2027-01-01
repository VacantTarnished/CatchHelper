import type { OwnedPokemon } from "../../../src/game/save/model/interfaces/ownedPokemon";
import type { Save } from "../../../src/game/save/model/interfaces/save";
import { createSave } from "./createSave";

/** A save with these Pokémon, of which one is on an expedition in the Underground that isn't collected yet. */
export async function createSaveWithOneAway(
  pokemon: readonly OwnedPokemon[],
  away: OwnedPokemon | undefined,
): Promise<Save> {
  if (away === undefined) {
    throw new Error("Nobody was named who is in the Underground.");
  }

  return createSave(pokemon, { under: { slots: [{ bay: 0, team: [away.uid] }] } });
}
