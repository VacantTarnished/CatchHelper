/** What a Pokémon likes and dislikes, by the short names of the stats. */
export interface SavedTaste {
  h: string;
  up: Record<string, number>;
}
