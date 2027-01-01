import type { ZoneBoss } from "./zoneBoss";

/** A place on the game's map where a legendary Pokémon waits. */
export interface LegendaryZone {
  id: number;
  /** The key of its region, by which a linked region is judged. */
  region: string;
  /** The player's Pokémon fight at most at this level, and the boss has it. */
  level: number;
  /** The keys of moves that the game sets for this boss. */
  counterMove?: string;
  burstMove?: string;
  /** Pairs of a type's position in the type chart and what the weather and the night multiply its damage with. */
  typeFactors: readonly (readonly number[])[];
  /** One, or each form that the boss can have. */
  bosses: readonly ZoneBoss[];
}
