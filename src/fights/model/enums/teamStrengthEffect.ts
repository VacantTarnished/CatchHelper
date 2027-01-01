/** What a strong team does to its boss. How strong a team is follows from the levels and ranks of those that aren't shiny. */
export const TeamStrengthEffect: {
  readonly Nothing: "nothing";
  readonly MoreHitPoints: "moreHitPoints";
  /** The power even grows with the square of it. */
  readonly MoreHitPointsAndPower: "moreHitPointsAndPower";
} = {
  Nothing: "nothing",
  MoreHitPoints: "moreHitPoints",
  MoreHitPointsAndPower: "moreHitPointsAndPower",
} as const;

export type TeamStrengthEffect = (typeof TeamStrengthEffect)[keyof typeof TeamStrengthEffect];
