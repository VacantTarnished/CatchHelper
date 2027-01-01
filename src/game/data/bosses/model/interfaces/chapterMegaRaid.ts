/** A Mega Raid that appears in a chapter of the story from time to time. */
export interface ChapterMegaRaid {
  /** The id of the Mega. */
  bossId: number;
  /** The key of its region, by which a linked region is judged. */
  region: string;
  /** Missing where the boss has the usual strength of such a raid. */
  hitPoints?: number;
  power?: number;
  /** Pairs of a type's position in the type chart and what the raid's weather multiplies its damage with. */
  typeFactors: readonly (readonly number[])[];
}
