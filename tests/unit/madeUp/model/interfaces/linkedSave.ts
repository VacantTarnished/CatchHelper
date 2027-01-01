import type { OwnedPokemon } from "../../../../../src/game/save/model/interfaces/ownedPokemon";
import type { Save } from "../../../../../src/game/save/model/interfaces/save";

/** A save with linked regions, and who is in it. */
export interface LinkedSave {
  save: Save;
  fromKalos: OwnedPokemon;
  fromKanto: OwnedPokemon;
}
