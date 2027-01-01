/** What the open screen shows about the Pokéblock Boss of today. */
export interface DayChoice {
  /** The Pokémon that is the boss. */
  bossId: number;
  /** The game's name for the picture of today's taste, such as `taste-bitter`. */
  item: string;
}
