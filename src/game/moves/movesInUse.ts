import { getEntryAt } from "../../lists/entryAt";
import { ATTACK_FIELDS, MOVES, STATUS_MOVES } from "../data/gameData";
import type { Move } from "../data/model/interfaces/move";
import type { Species } from "../data/model/interfaces/species";
import type { StatusMove } from "../data/model/interfaces/statusMove";
import type { MovesInUse } from "./model/interfaces/movesInUse";

export const NOTHING_SWITCHED_OFF: ReadonlySet<string> = new Set();

/**
 * The moves a Pokémon fights with, by the game's rule: what is switched off is not used, but a Pokémon that would have no attack left keeps all.
 */
export function getMovesInUse(species: Species, level: number, switchedOff: ReadonlySet<string>): MovesInUse {
  const attacks: Move[] = getLearnedMoves(species.attacks, MOVES, level);
  const statusMoves: StatusMove[] = getLearnedMoves(species.statusMoves ?? [], STATUS_MOVES, level);

  if (switchedOff.size === 0) {
    return { attacks, statusMoves };
  }

  const attacksLeft: Move[] = attacks.filter(({ key }: Move) => !switchedOff.has(key));

  if (attacksLeft.length === 0) {
    return { attacks, statusMoves };
  }

  return { attacks: attacksLeft, statusMoves: statusMoves.filter(({ key }: StatusMove) => !switchedOff.has(key)) };
}

function getLearnedMoves<LearnedMove>(
  levelsAndPlaces: readonly number[],
  moves: readonly LearnedMove[],
  level: number,
): LearnedMove[] {
  const learned: LearnedMove[] = [];

  for (let place: number = 0; place < levelsAndPlaces.length; place += ATTACK_FIELDS) {
    // A species lists its moves from the lowest level up.
    if (getEntryAt(levelsAndPlaces, place) > level) {
      break;
    }

    learned.push(getEntryAt(moves, getEntryAt(levelsAndPlaces, place + 1)));
  }

  return learned;
}
