import type { OwnedPokemon } from "../save/model/interfaces/ownedPokemon";

/** The game shows nothing for it. */
export const NO_RANK: number = 0;

/** With a rank a Pokémon never evolves again, whatever its species could become. */
export function canStillEvolve({ rank, species }: OwnedPokemon): boolean {
  return rank === NO_RANK && species.evolves === true;
}
