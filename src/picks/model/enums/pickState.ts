/** How a part of the recommendation compares with what the player has picked so far. */
export const PickState: {
  readonly Followed: "followed";
  readonly Replaced: "replaced";
  readonly Missing: "missing";
} = {
  Followed: "followed",
  /** Another Pokémon stands in the team instead. */
  Replaced: "replaced",
  Missing: "missing",
} as const;

export type PickState = (typeof PickState)[keyof typeof PickState];
