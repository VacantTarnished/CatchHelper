/**
 * Names a fight by its kind and by everything that the page says about it, such as the boss, the tier, or the taste of the day. So a fight
 * that is another one on the next day has another id then.
 */
export function createFightId(kind: string, choice: object = {}): string {
  return `${kind} ${JSON.stringify(choice)}`;
}
