/** How long a team attacks the shield of the world boss, which goes by the strengths of its members added up. */
export interface AttackTime {
  /** The time of a team with the usual strength. */
  usualSeconds: number;
  usualStrength: number;
  /** 0.5 means that four times the strength gives twice the time. */
  exponent: number;
  fewestSeconds: number;
  mostSeconds: number;
}
