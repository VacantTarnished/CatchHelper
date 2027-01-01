import type { Settings } from "./settings";

/** What our page with the settings shows. */
export interface ShownSettings {
  settings: Settings;
  /** Whether the player's last choice could not be stored, so that the settings before it still count. */
  unsaved: boolean;
}
