/** The regions that a rule of the game names, under the game's names. All of them are in the data file (`REGIONS`). */
export const RegionId: {
  readonly Kanto: "kanto";
  readonly Johto: "johto";
  readonly Hoenn: "hoenn";
  readonly Sinnoh: "sinnoh";
} = {
  Kanto: "kanto",
  Johto: "johto",
  Hoenn: "hoenn",
  Sinnoh: "sinnoh",
} as const;

export type RegionId = (typeof RegionId)[keyof typeof RegionId];
