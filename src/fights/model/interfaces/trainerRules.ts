/** What makes the Pokémon of an Elite League trainer stronger than others. */
export interface TrainerRules {
  /** What their HP are multiplied with. */
  hitPoints: number;
  /** How often a condition works on them, compared to others. */
  conditionChance: number;
}
