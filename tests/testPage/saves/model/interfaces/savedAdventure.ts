/** What the player fights besides the normal adventure. At most one of them runs, and the others are empty. With the speed of all fights. */
export interface SavedAdventure {
  event: object | null;
  zone: object | null;
  league: object | null;
  tower: object | null;
  /** The place of the last chapter that the player has reached. */
  unlocked: number;
  badges: string[];
  /** How fast the game runs. */
  speed: number;
}
