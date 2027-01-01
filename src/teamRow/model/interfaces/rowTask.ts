import type { Settings } from "../../../settings/model/interfaces/settings";
import type { OpenFight } from "./openFight";

/** All that the content of a row depends on. */
export interface RowTask {
  fight: OpenFight;
  /** What counts of the player's save, as `describeFightSave` puts it. */
  save: string;
  settings: Settings;
}
