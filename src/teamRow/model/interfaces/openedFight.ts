import type { Settings } from "../../../settings/model/interfaces/settings";
import type { OpenFight } from "./openFight";

/** What the player has opened the popup with. */
export interface OpenedFight {
  fight: OpenFight;
  /** As the game wrote it, or nothing when there is none. */
  saveText: string | null;
  settings: Settings;
}
