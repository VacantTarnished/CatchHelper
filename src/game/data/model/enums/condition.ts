/** What an attack can do to a Pokémon besides damage, under the game's names. A Pokémon can be confused next to any other. */
export const Condition: {
  readonly Burn: "burn";
  readonly Poison: "poison";
  readonly Sleep: "sleep";
  readonly Freeze: "freeze";
  readonly Paralysis: "paralysis";
  readonly Confusion: "confusion";
} = {
  Burn: "burn",
  Poison: "poison",
  Sleep: "sleep",
  Freeze: "freeze",
  Paralysis: "paralysis",
  Confusion: "confusion",
} as const;

export type Condition = (typeof Condition)[keyof typeof Condition];
