/** What a type's damage is multiplied with when nothing changes it. */
const USUAL_DAMAGE: number = 1;

/** From the pairs of the data file: the type's position in the type chart, and what its damage is multiplied with. */
export function toTypeFactors(pairs: readonly (readonly number[])[]): Map<number, number> {
  return new Map(pairs.map(([type = 0, factor = USUAL_DAMAGE]: readonly number[]) => [type, factor]));
}
