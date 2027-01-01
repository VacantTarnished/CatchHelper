/** Damage grows with the level of the attacker: this is the game's `2 * level / 5 + 2`, divided by its 50. */
export function calculateLevelFactor(level: number): number {
  return ((2 * level) / 5 + 2) / 50;
}
