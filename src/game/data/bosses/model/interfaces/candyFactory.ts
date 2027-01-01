/** Who waits in the Candy Factory, and how strong they are on which floor. */
export interface CandyFactory {
  opponentsPerFloor: number;
  /** Pairs of a floor and the level there. It rises evenly from one to the next and stays the same after the last. */
  levels: readonly (readonly number[])[];
  /** From this floor on the opponents have rank 1, and one more after every so many floors, up to the highest one. */
  ranksFrom: number;
  floorsPerRank: number;
  /** By which share all their stats grow on every floor once they have the highest rank. */
  growthPerFloor: number;
  /** Every so many floors nobody waits, and the team is healed. */
  floorsPerCamp: number;
  /** By the key of the day's type everyone who can be met. */
  opponents: Readonly<Record<string, readonly number[]>>;
}
