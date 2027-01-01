/** What a fight asks of a team beyond what always holds: one mega at most, and no two of the same. */
export interface TeamRules {
  /** Whether a Pokémon and its shiny twin count as the same. */
  onePerSpecies: boolean;
  oneLegendary: boolean;
}
