/** What the game sets for a single boss. Whatever is missing has the game's usual value for that kind of fight. */
export interface BossKnobs {
  hitPoints?: number;
  power?: number;
  /** The player's Pokémon fight at most at this level. */
  level?: number;
  /** The keys of its attacks for the counter and for the strike against everyone. */
  counterMove?: string;
  burstMove?: string;
  /** What the weather and the night multiply damage with, by the type's position in the type chart. */
  typeFactors?: ReadonlyMap<number, number>;
}
