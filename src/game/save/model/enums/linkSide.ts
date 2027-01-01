/** On which side of two linked regions the player is at the moment, under the game's names. */
export const LinkSide: {
  readonly OldRegions: "from";
  readonly NewRegion: "to";
} = {
  OldRegions: "from",
  NewRegion: "to",
} as const;

export type LinkSide = (typeof LinkSide)[keyof typeof LinkSide];
