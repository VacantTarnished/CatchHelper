/** A move as the data file has it: `physical` is 1 or 0. What stands behind `accuracy` is missing for most moves. */
export type MoveNumbers = readonly [
  key: string,
  type: number,
  physical: number,
  strength: number,
  sameTypeStrength: number,
  power: number,
  accuracy: number,
  hits?: readonly number[],
  hasDrawnHits?: number,
  conditions?: readonly string[],
  chance?: number,
];
