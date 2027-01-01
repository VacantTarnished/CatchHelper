/** A part of the game's story. The next one with a gym says how high the level of a Pokémon can get. */
export interface Chapter {
  /** The key of its region. */
  region: string;
  levelCap: number;
  /** Whether its cap holds until the player has got past it. */
  holdsLevel: boolean;
  /** A player who has one of these badges has got past it. Only the last chapter of a region has any. */
  championBadges: readonly string[];
  /** Whether it counts among the badges that the shop asks for. */
  givesBadge: boolean;
}
