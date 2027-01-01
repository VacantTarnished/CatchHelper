const LOWEST_PERCENT: number = 0;
const HIGHEST_PERCENT: number = 100;
const DIGITS: RegExp = /^\d+$/;

/** Whether it is a whole number from 0 to 100. What was stored or typed can be anything. */
export function isPercentage(value: unknown): value is number {
  return typeof value === "number" && Number.isInteger(value) && value >= LOWEST_PERCENT && value <= HIGHEST_PERCENT;
}

/** What the player has typed. Nothing when it is no whole number from 0 to 100. */
export function parsePercentage(text: string): number | undefined {
  // A Japanese, Chinese or Korean keyboard can write digits as wide as its other characters.
  const digits: string = text.normalize("NFKC").trim();
  const percentage: number = Number(digits);

  return DIGITS.test(digits) && isPercentage(percentage) ? percentage : undefined;
}
