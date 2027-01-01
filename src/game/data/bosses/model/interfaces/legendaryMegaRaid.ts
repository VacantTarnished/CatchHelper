import type { EliteTier } from "./eliteTier";

/** One of the bosses that take turns in the weekly Legendary Mega Raid. */
export interface LegendaryMegaRaid {
  /** The id of the Mega. */
  bossId: number;
  /** The key of its region, by which a linked region is judged. */
  region: string;
  /** The keys of moves that the game sets for this boss. */
  counterMove?: string;
  burstMove?: string;
  /** Pairs of a type's position in the type chart and what the weather multiplies its damage with. */
  typeFactors: readonly (readonly number[])[];
  /** From tier I on. */
  tiers: readonly EliteTier[];
  /** Its shiny version, which is there to be caught after the last tier and has that one's rank. */
  shinyBoss: EliteTier;
}
