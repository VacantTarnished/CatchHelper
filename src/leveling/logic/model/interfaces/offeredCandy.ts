/** A kind of Exp. Candy as the player can get at it. */
export interface OfferedCandy {
  key: string;
  xp: number;
  owned: number;
  /** For one. Nothing when the shop doesn't sell it yet. */
  price?: number;
}
