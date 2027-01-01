/** The moves in use that do anything to one opponent, by their keys. */
export interface WorkingMoves {
  attacks: readonly string[];
  /** Those that can give the opponent a condition, the last one learned first. */
  statusMoves: readonly string[];
}
