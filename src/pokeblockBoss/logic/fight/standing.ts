/** Makes the logistic curve as steep as the normal distribution. */
const STEEPNESS: number = 1.702;

/**
 * How likely a Pokémon still stands, when the harm that it has taken is spread around its mean like the sum of many draws
 * (normal distribution). The logistic curve is never off by more than 1 percent and is quick to work out.
 */
export function calculateChanceOfStanding(hitPoints: number, meanHarm: number, variance: number): number {
  if (meanHarm === 0) {
    return 1;
  }

  return 1 / (1 + Math.exp((-STEEPNESS * (hitPoints - meanHarm)) / Math.sqrt(variance)));
}
