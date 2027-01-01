/** Who fights beside the player's Pokémon in a shiny raid when no friends lend any. The game makes them up with luck. */
export interface ShinyRaidHelpers {
  count: number;
  /** The mean of what the game draws from. */
  level: number;
  rank: number;
  /** The ids of those the game chooses from, by the key of the region. */
  pokemonByRegion: Readonly<Record<string, readonly number[]>>;
}
