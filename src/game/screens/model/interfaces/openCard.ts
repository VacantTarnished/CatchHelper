import type { ShownXp } from "./shownXp";

/** The card of a Pokémon that the player owns, as far as it says which one that is. */
export interface OpenCard {
  /** The game makes a new one for every Pokémon, and whenever it opens a card anew. */
  element: Element;
  /** The part with the level's XP and the buttons of the candies. */
  candies: Element;
  speciesId: number;
  shiny: boolean;
  level: number;
  /** 0 without one, and nothing when the card doesn't say it in a way that is known. */
  rank?: number;
  /** Nothing when the Pokémon gains none at the moment. */
  xp?: ShownXp;
  /** Whether the button for a higher rank is there and works. */
  canRankUp: boolean;
}
