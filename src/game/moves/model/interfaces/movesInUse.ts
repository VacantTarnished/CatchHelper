import type { Move } from "../../../data/model/interfaces/move";
import type { StatusMove } from "../../../data/model/interfaces/statusMove";

/** The moves that a Pokémon has learned and that the player hasn't switched off, both from the lowest level up. */
export interface MovesInUse {
  attacks: readonly Move[];
  statusMoves: readonly StatusMove[];
}
