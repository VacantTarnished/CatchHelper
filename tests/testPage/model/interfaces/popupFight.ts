import type { SavedPokemon } from "../../saves/model/interfaces/savedPokemon.ts";

/** What the popup for choosing a team is opened for. Every fight of the game uses the same popup. */
export interface PopupFight {
  /** The left part of its head. */
  head: string;
  size: number;
  /** How many places are for the player's own Pokémon, where friends have others. All of them when it is missing. */
  ownPlaces?: number;
  /** Those that friends have lent. They stand behind the player's own. */
  lent?: readonly SavedPokemon[];
  team: SavedPokemon[];
  /** The teams of the logbook, which only the Underground has. */
  loggedTeams?: readonly (readonly SavedPokemon[])[];
  /** Who can be picked right now. */
  getChoices: () => SavedPokemon[];
  /** Those that the list shows without letting them be picked, each with what stands under it instead of its level. */
  getLocked?: () => ReadonlyMap<SavedPokemon, string>;
  /** Whether friends can lend a Pokémon for it. The game then says how many have. */
  canBorrow?: boolean;
  /** Called when the team has changed. */
  onChange: () => void;
  /** What stands beside the button at the bottom, such as a menu. */
  drawSide?: () => string;
  /** Called when the player has chosen something else in that menu. */
  onSideChange?: (menu: HTMLSelectElement) => void;
  /** What the button at the bottom does. Without it there is none. */
  start?: () => void;
}
