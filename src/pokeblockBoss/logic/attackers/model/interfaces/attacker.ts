import type { OwnedPokemon } from "../../../../../game/save/model/interfaces/ownedPokemon";

/** One of the player's Pokémon against the boss of the day. All damage is the mean over the luck of a hit. */
export interface Attacker {
  pokemon: OwnedPokemon;
  /** Of each group a team holds only one. */
  group: string;
  hitPoints: number;
  /** What one attack deals, for each bar of the boss. */
  damageByBar: readonly number[];
  /** What each move of the boss deals to it, for each bar. */
  harmByBar: readonly (readonly number[])[];
}
