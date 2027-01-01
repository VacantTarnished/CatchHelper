import type { ColorScheme } from "../../../testPage/model/enums/colorScheme.ts";
import type { SaveKind } from "../../../testPage/saves/model/enums/saveKind.ts";

/** What the test page shows. Everything that isn't named is as in most of the tests. */
export interface PageChoice {
  save?: SaveKind;
  /** The name of a fight outside of the Underground. */
  fight?: string;
  slots?: number;
  /** The slots in which an expedition is running. */
  busy?: readonly number[];
  /** The highest floor that the player has cleared. */
  record?: number;
  /** How many expeditions the player can still send today. */
  left?: number;
  /** Whether the page saves again and again without the player, as the game does. */
  savesByItself?: boolean;
  colors?: ColorScheme;
  language?: string;
}
