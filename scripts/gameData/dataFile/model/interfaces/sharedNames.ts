/** What the file with the names holds besides the Pokémon. */
export interface SharedNames {
  languages: readonly string[];
  level: readonly string[];
  bossLevel: readonly string[];
  bossRank: readonly string[];
  floor: readonly string[];
  start: readonly string[];
  candies: Readonly<Record<string, readonly string[]>>;
  dayCare: readonly string[];
  /** By the names that the save has for them. */
  moves: Readonly<Record<string, readonly string[]>>;
  themes: Readonly<Record<string, readonly string[]>>;
}
