/** What the player is told about a team, by how its fight ends. */
export const EstimateKind: {
  /** How often it wins, and how long that takes. */
  readonly Wins: "wins";
  /** Between which floors it falls, where it goes on until it does. */
  readonly Falls: "falls";
  /** How strong the boss gets. */
  readonly Strength: "strength";
} = {
  Wins: "wins",
  Falls: "falls",
  Strength: "strength",
} as const;

export type EstimateKind = (typeof EstimateKind)[keyof typeof EstimateKind];
