/** The strongest attack of one type and kind that a Pokémon has, at its level. */
export interface StrongestAttack {
  /** Position in the type chart, or `TYPELESS`. */
  type: number;
  physical: boolean;
  /** Strength times the stat behind it: what is left is to divide by the other side's defense. */
  force: number;
}
