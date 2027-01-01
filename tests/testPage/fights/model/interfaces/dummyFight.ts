import type { SavedPokemon } from "../../../saves/model/interfaces/savedPokemon.ts";

/** A fight outside of the Underground that the test page can show: its sheet on a screen of the game, and the popup for its team. */
export interface DummyFight {
  /** Names it in the yellow corner. */
  label: string;
  /** The game's name of the screen, which stands behind `screen-` in its id. */
  screen: string;
  /** What is on that screen, with the game's classes and attributes. A click on what has `data-opens-popup` opens the popup. */
  sheet: string;
  /** The left part of the popup's head. */
  popupHead: string;
  /**
   * What stands behind that in the head and on the sheet, in turn. The next one comes with a click on what has `data-next-note` on the sheet, where it
   * replaces what has `data-note`. Like in the game, a popup that is open keeps the one it was opened with.
   */
  notes?: readonly string[];
  /** How many places the team has. */
  size: number;
  /** How many of them are for the player's own Pokémon, where friends have places of their own. */
  ownPlaces?: number;
  /** Who stands in the places of the friends. */
  lent?: readonly SavedPokemon[];
  /** Under which name the game keeps the team in the save. */
  teamKey: string;
}
