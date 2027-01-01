/** Whether a number that the page gave is one that counts or names something, from 1 on. What the page says can be anything. */
export function isCount(value: number): boolean {
  return Number.isInteger(value) && value > 0;
}
