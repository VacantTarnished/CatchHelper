import type { Journey } from "./journey";
import type { OwnedPokemon } from "./ownedPokemon";
import type { Underground } from "./underground";
import type { WorldBossWeek } from "./worldBossWeek";

/** The part of the player's save that the recommendations need. */
export interface Save {
  pokemon: readonly OwnedPokemon[];
  underground: Underground;
  uidsInCandyFactory: ReadonlySet<string>;
  /** Those in the team of a raid, an event, a legendary zone or the league, as long as it runs. */
  uidsInFight: ReadonlySet<string>;
  /**
   * Those who have attacked the first shield of the weekly world boss. It counts only on the screen of that shield (`worldBoss.ts`).
   * Nothing when it isn't understood.
   */
  uidsRestingFromFirstShield?: ReadonlySet<string>;
  /** The same for its second shield, and only for the screen of that one. Who rests from one shield may attack the other. */
  uidsRestingFromSecondShield?: ReadonlySet<string>;
  /** Nothing until the player has fought the world boss as an Elite, or when it isn't understood. It can be of an earlier week. */
  worldBossWeek?: WorldBossWeek;
  /** How fast the game runs, as the player has chosen it. 1 is the slowest and what a new player has. */
  speed: number;
  /** The region a player is about to finish, while it is linked with the one before. */
  linkedRegion?: string;
  /** Nothing when it isn't understood. */
  journey?: Journey;
  /**
   * How many of each item are in the bag, by the names that the game's code has for them. It is the bag of the side that the player is on.
   * Nothing when it isn't understood.
   */
  items?: ReadonlyMap<string, number>;
  /** Who is in the day care. They are not among `pokemon`. */
  inDayCare: readonly OwnedPokemon[];
}
