import type { AttackLists } from "../attacks/attackLists.ts";
import type { AttackMove } from "../attacks/model/interfaces/attackMove.ts";
import type { LearnedAttack } from "../attacks/model/interfaces/learnedAttack.ts";
import type { LearnedStatusMove } from "../attacks/model/interfaces/learnedStatusMove.ts";
import type { StatusMove } from "../attacks/model/interfaces/statusMove.ts";
import type { PokedexEntry } from "../pokedex/model/interfaces/pokedexEntry.ts";
import type { LearnedMoves } from "./model/interfaces/learnedMoves.ts";
import type { PokemonWithAttacks } from "./model/interfaces/pokemonWithAttacks.ts";

export function collectLearnedMoves(pokedex: readonly PokedexEntry[], attackLists: AttackLists): LearnedMoves {
  const pokemon: PokemonWithAttacks[] = pokedex.map((entry: PokedexEntry) => ({
    pokemon: entry,
    attacks: attackLists.getAttacks(entry),
    statusMoves: attackLists.getStatusMoves(entry),
  }));

  return { pokemon, attacks: collectAttacks(pokemon), statusMoves: collectStatusMoves(pokemon) };
}

/**
 * Every move that a Pokémon attacks with, once. They are in the order in which the Pokédex names them, so that the moves of new
 * Pokémon come last and the places of all others stay.
 */
function collectAttacks(pokemon: readonly PokemonWithAttacks[]): Map<string, AttackMove> {
  const learned: LearnedAttack[] = pokemon.flatMap((entry: PokemonWithAttacks) => entry.attacks);

  return new Map(learned.map(({ move }: LearnedAttack) => [move.key, move]));
}

/** In the same order as the attacks, for the same reason. */
function collectStatusMoves(pokemon: readonly PokemonWithAttacks[]): Map<string, StatusMove> {
  const learned: LearnedStatusMove[] = pokemon.flatMap((entry: PokemonWithAttacks) => entry.statusMoves);

  return new Map(learned.map(({ move }: LearnedStatusMove) => [move.key, move]));
}
