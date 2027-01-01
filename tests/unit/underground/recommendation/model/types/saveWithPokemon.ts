import type { PlainSave } from "../../../../../testPage/saves/model/interfaces/plainSave";

/** A save whose list of Pokémon is not as the game writes it. */
export type SaveWithPokemon<Pokemon> = Omit<PlainSave, "mons"> & { mons: Pokemon };
