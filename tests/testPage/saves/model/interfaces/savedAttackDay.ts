/** What the game's save holds about the attacks on one shield of the weekly world boss. */
export interface SavedAttackDay {
  /** The week of the event, counted from the first one, and its day from 0 on. The other values belong to them. */
  ed: number;
  day: number;
  /** How many attacks there were on that day, and the uids of those who made them. */
  n: number;
  used: Record<string, number>;
}
