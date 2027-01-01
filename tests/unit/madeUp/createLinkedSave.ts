import type { OwnedPokemon } from "../../../src/game/save/model/interfaces/ownedPokemon";
import { createSave } from "./createSave";
import type { LinkedSave } from "./model/interfaces/linkedSave";
import { createOwnedPokemon } from "./ownedPokemon";
import { GARCHOMP, SNORLAX } from "./pokemonIds";

/** For the rule that whoever is from a linked region can fight only there. Here Unova is linked to Kalos. */
export async function createLinkedSave(): Promise<LinkedSave> {
  const fromKalos: OwnedPokemon = createOwnedPokemon(GARCHOMP, { homeRegion: "kalos" });
  const fromKanto: OwnedPokemon = createOwnedPokemon(SNORLAX);

  return {
    save: await createSave([fromKalos, fromKanto], { link: { from: "unova", to: "kalos" } }),
    fromKalos,
    fromKanto,
  };
}
