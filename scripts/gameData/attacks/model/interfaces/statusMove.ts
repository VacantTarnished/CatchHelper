import type { MoveEffect } from "../../../conditions/model/interfaces/moveEffect.ts";

/** A move without damage that gives its target a condition. All others without damage do nothing in this game. */
export interface StatusMove extends MoveEffect {
  key: string;
  type: string;
}
