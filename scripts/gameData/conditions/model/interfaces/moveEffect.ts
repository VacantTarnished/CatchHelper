/** What a move does to its target besides damage. */
export interface MoveEffect {
  /** The game draws one of them. For nearly every move there is only one. */
  conditions: readonly string[];
  /** From 0 to 100. */
  chance: number;
}
