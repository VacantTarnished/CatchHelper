import type { Move } from "../game/data/model/interfaces/move";
import type { StatusMove } from "../game/data/model/interfaces/statusMove";
import type { MovesInUse } from "../game/moves/model/interfaces/movesInUse";
import { getMovesInUse, NOTHING_SWITCHED_OFF } from "../game/moves/movesInUse";
import type { OwnedPokemon } from "../game/save/model/interfaces/ownedPokemon";

/** The same one with every attack on, which is the same object when none is off. */
export function switchAllOn(pokemon: OwnedPokemon): OwnedPokemon {
  return pokemon.switchedOffMoves.size === 0 ? pokemon : { ...pokemon, switchedOffMoves: NOTHING_SWITCHED_OFF };
}

/** Which Pokémon it is, and what is switched off. The same for the same switches, in whatever order they were made. */
export function describeSwitches({ uid, switchedOffMoves }: OwnedPokemon): string {
  return [uid, ...[...switchedOffMoves].sort()].join(" ");
}

/** What is left on, by its keys: first the moves that give a condition, then the attacks. */
export function listKeysInUse({ species, level, switchedOffMoves }: OwnedPokemon): string[] {
  const { attacks, statusMoves }: MovesInUse = getMovesInUse(species, level, switchedOffMoves);

  return [...statusMoves, ...attacks].map(({ key }: Move | StatusMove) => key);
}
