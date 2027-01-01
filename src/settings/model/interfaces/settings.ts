/**
 * What the player has chosen for CatchHelper. The browser keeps each of them under the name that it has here, so none is ever renamed
 * once it has been in a version that somebody uses.
 */
export interface Settings {
  /** Whether the time that a team needs counts too, in the fights where it matters. Otherwise only how often it wins does. */
  fastestTeam: boolean;
  /** How many percent of the average loot a later start in the Underground may cost at most. A whole number from 0 to 100. */
  highestLootLossPercent: number;
}
