import type { ContentScriptContext } from "wxt/utils/content-script-context";
import type { OptionsPlaces } from "../game/screens/model/interfaces/optionsPlaces";
import { OptionsPopup } from "../game/screens/optionsPopup";
import { LoadedOnce } from "../loading/loadedOnce";
import { logOnce } from "../logging/logOnce";
import type { Settings } from "./model/interfaces/settings";
import type { ShownSettings } from "./model/interfaces/shownSettings";
import type { SettingsStore } from "./settingsStore";
import type { SettingsPanels } from "./ui/settingsPanels";

/**
 * Our entry in the game's popup with its settings, and the page that it opens. The game knows nothing of it: as soon as the player chooses an
 * entry of the game, ours is no longer chosen.
 */
export class SettingsEntry {
  private readonly popup: OptionsPopup = new OptionsPopup(
    () => {
      this.shown = undefined;
      this.cancelReading();
      this.update();
    },
    () => {
      this.update();
    },
  );
  private readonly loadedPanels: LoadedOnce<void> = new LoadedOnce(() => this.loadPanels());
  private panels?: SettingsPanels;
  /** Nothing while the game shows a page of its own. */
  private shown?: ShownSettings;
  /** Counts who has begun to read the settings. Only the last one may show them. */
  private reads: number = 0;

  constructor(
    private readonly context: ContentScriptContext,
    private readonly store: SettingsStore,
  ) {}

  start(): void {
    const stopWatching: () => void = this.store.watch(() => {
      if (this.shown !== undefined) {
        void this.showSettings(this.shown.unsaved);
      }
    });
    this.context.onInvalidated(() => {
      this.popup.stop();
      this.panels?.hide();
      // Last, because the browser can refuse it once the extension is gone, and the rest has to be cleaned up anyway.
      stopWatching();
    });
    this.popup.start();
  }

  /** Whoever still reads the settings shows nothing then, and doesn't open our page again. */
  private cancelReading(): void {
    this.reads++;
  }

  private update(): void {
    // Asking also tells the script when the extension was reloaded, which Chrome doesn't do by itself.
    if (this.context.isInvalid) {
      return;
    }

    const places: OptionsPlaces | undefined = this.popup.getPlaces();

    if (places === undefined) {
      this.panels?.hide();
    } else if (this.panels === undefined) {
      void this.createPanels();
    } else {
      this.panels.show(places, this.shown);
    }
  }

  private async createPanels(): Promise<void> {
    try {
      await this.loadedPanels.get();
    } catch (error) {
      logOnce("The settings of CatchHelper could not be shown.", error);
    }
  }

  /** `import()` saves no reading, because the build makes one script of everything. It only puts off what a file does when it starts. */
  private async loadPanels(): Promise<void> {
    const panelsFile: typeof import("./ui/settingsPanels") = await import("./ui/settingsPanels");
    const panels: SettingsPanels = await panelsFile.SettingsPanels.create(
      this.context,
      () => {
        void this.showSettings(false);
      },
      (change: Partial<Settings>) => {
        void this.changeSettings(change);
      },
    );

    // Nobody would tell these panels to go away.
    if (!this.context.isInvalid) {
      this.panels = panels;
      this.update();
    }
  }

  private async changeSettings(change: Partial<Settings>): Promise<void> {
    const stored: boolean = await this.store.store(change);

    // Not when the player has gone to a page of the game meanwhile.
    if (this.shown !== undefined) {
      await this.showSettings(!stored);
    }
  }

  /** Two quick choices let it run twice at the same time. The later one read what counts. */
  private async showSettings(unsaved: boolean): Promise<void> {
    this.cancelReading();
    const read: number = this.reads;
    const settings: Settings = await this.store.read();

    if (read === this.reads) {
      this.shown = { settings, unsaved };
      this.update();
    }
  }
}
