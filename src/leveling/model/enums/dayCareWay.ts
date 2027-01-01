/** Whom the player can put into the day care to raise a Pokémon without a candy. */
export const DayCareWay: {
  readonly Relative: "relative";
  readonly Itself: "itself";
} = {
  /** A shiny one of its family. */
  Relative: "relative",
  /** It is shiny, and the only one of its family that the player has. */
  Itself: "itself",
} as const;

export type DayCareWay = (typeof DayCareWay)[keyof typeof DayCareWay];
