import type { LeagueTrainer } from "./leagueTrainer";

/** The Pokémon League of a region, which comes back stronger in five Elite tiers. */
export interface EliteLeague {
  /** The key of its region. */
  region: string;
  /** In the order in which the player meets them. */
  trainers: readonly LeagueTrainer[];
}
