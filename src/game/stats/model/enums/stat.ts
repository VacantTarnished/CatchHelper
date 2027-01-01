/** The stats of a Pokémon under the game's names, in the order in which the data file lists their values. */
export const Stat: {
  readonly HitPoints: "hp";
  readonly Attack: "atk";
  readonly Defense: "def";
  readonly SpecialAttack: "spa";
  readonly SpecialDefense: "spd";
  readonly Speed: "spe";
} = {
  HitPoints: "hp",
  Attack: "atk",
  Defense: "def",
  SpecialAttack: "spa",
  SpecialDefense: "spd",
  Speed: "spe",
} as const;

export type Stat = (typeof Stat)[keyof typeof Stat];
