/** The two looks of the game, by the names that stand in the address of the test page. */
export const ColorScheme: {
  readonly Dark: "dark";
  readonly Light: "light";
} = {
  Dark: "dark",
  Light: "light",
} as const;

export type ColorScheme = (typeof ColorScheme)[keyof typeof ColorScheme];
