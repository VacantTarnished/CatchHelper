import { getFreePokemon } from "../../availability/freePokemon";
import { isArceus } from "../../game/arceus/arceusForms";
import type { FightSave } from "../../game/save/model/interfaces/fightSave";
import type { OwnedPokemon } from "../../game/save/model/interfaces/ownedPokemon";

/** Who is free for the world boss. It is an Arceus, and the game lets no form of it fight against itself. */
export function getFreeAttackers(save: FightSave, region?: string): OwnedPokemon[] {
  return getFreePokemon(save, region).filter(({ species }: OwnedPokemon) => !isArceus(species));
}
