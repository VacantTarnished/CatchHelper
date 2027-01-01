import { MOVES } from "../data/gameData";
import type { Move } from "../data/model/interfaces/move";

/** An attack that the data file names itself, so a missing one is a mistake in that file. */
export function getMove(key: string): Move {
  const move: Move | undefined = MOVES.find((candidate: Move) => candidate.key === key);

  if (move === undefined) {
    throw new Error(`The game's data has no attack "${key}".`);
  }

  return move;
}
