import { createTeamMember } from "../fights/fighters";
import type { Fighter } from "../fights/model/interfaces/fighter";
import type { FightKind } from "../fights/model/interfaces/fightKind";
import { findWorkingMoves } from "../fights/workingMoves";
import type { OwnedPokemon } from "../game/save/model/interfaces/ownedPokemon";

/** Whether what differs in the switches of the same Pokémon makes no difference against the boss, in none of its forms. */
export function haveSameEffect(
  one: OwnedPokemon,
  other: OwnedPokemon,
  opponents: readonly Fighter[],
  kind: FightKind,
): boolean {
  return describeWorkingMoves(one, opponents, kind) === describeWorkingMoves(other, opponents, kind);
}

function describeWorkingMoves(pokemon: OwnedPokemon, opponents: readonly Fighter[], kind: FightKind): string {
  return JSON.stringify(findWorkingMoves(createTeamMember(pokemon, kind), opponents, kind));
}
