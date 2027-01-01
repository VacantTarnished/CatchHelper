/** The conditions as small numbers, because looking something up in a list by them is much faster than by a name. */
export const ConditionCode: {
  readonly None: 0;
  readonly Burn: 1;
  readonly Poison: 2;
  readonly Sleep: 3;
  readonly Freeze: 4;
  readonly Paralysis: 5;
  readonly Confusion: 6;
} = {
  None: 0,
  Burn: 1,
  Poison: 2,
  Sleep: 3,
  Freeze: 4,
  Paralysis: 5,
  Confusion: 6,
} as const;

export type ConditionCode = (typeof ConditionCode)[keyof typeof ConditionCode];
