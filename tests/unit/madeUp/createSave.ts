import type { OwnedPokemon } from "../../../src/game/save/model/interfaces/ownedPokemon";
import type { Save } from "../../../src/game/save/model/interfaces/save";
import { readMadeUpSave } from "./readMadeUpSave";

/** A save with these Pokémon at hand, whatever else is in it. */
export async function createSave(pokemon: readonly OwnedPokemon[], changes: object = {}): Promise<Save> {
  return { ...(await readMadeUpSave(JSON.stringify({ mons: [], under: { slots: [] }, ...changes }))), pokemon };
}
