import type { GameValue } from "../../../gameCode/model/types/gameValue.ts";

/** A change that stands in the code by itself, with the id of its Pokémon. */
export interface FoundChange {
  id: number;
  moves: GameValue;
}
