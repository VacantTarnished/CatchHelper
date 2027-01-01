import { browser } from "wxt/browser";
import { logOnce } from "../logging/logOnce";
import type { Settings } from "./model/interfaces/settings";
import { DEFAULT_SETTINGS, toSettings } from "./settings";

/**
 * The only place that reads and writes the settings. They are in the extension's own storage, which the game's page can't see, and are the
 * same in every tab. Ask again instead of keeping them, because another tab can have changed them.
 */
export class SettingsStore {
  /** The defaults when the browser doesn't give them. */
  async read(): Promise<Settings> {
    try {
      return toSettings(await browser.storage.local.get(Object.keys(DEFAULT_SETTINGS)));
    } catch (error) {
      logOnce("The settings could not be read, so the usual ones count.", error);

      return DEFAULT_SETTINGS;
    }
  }

  /** Stores only what is given, so that two tabs don't undo what the other one has changed. Says whether it worked. */
  async store(change: Partial<Settings>): Promise<boolean> {
    try {
      await browser.storage.local.set(change);

      return true;
    } catch (error) {
      logOnce("A setting could not be stored.", error);

      return false;
    }
  }

  /**
   * Calls the function whenever something in the extension's storage was changed, in this tab or in another one. Only the settings are in there.
   * Gives what ends that.
   */
  watch(onChange: () => void): () => void {
    browser.storage.local.onChanged.addListener(onChange);

    return () => {
      browser.storage.local.onChanged.removeListener(onChange);
    };
  }
}
