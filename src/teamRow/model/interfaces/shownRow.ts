import type { OwnedPokemon } from "../../../game/save/model/interfaces/ownedPokemon";
import type { RowContent } from "./rowContent";

/** What the row shows while the popup is open. */
export interface ShownRow extends RowContent {
  /** All that the player owns, to tell who is picked. */
  owned: readonly OwnedPokemon[];
}
