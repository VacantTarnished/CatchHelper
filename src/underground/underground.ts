import type { ContentScriptContext } from "wxt/utils/content-script-context";
import { getGameDay } from "../game/save/day";
import { getSaveText } from "../game/save/saveText";
import { TeamPopup } from "../game/screens/teamPopup";
import { getSlotOfPopup, UndergroundScreen } from "../game/screens/undergroundScreen";
import { LoadedOnce } from "../loading/loadedOnce";
import { logOnce } from "../logging/logOnce";
import { pause } from "../pacing/portions";
import type { Settings } from "../settings/model/interfaces/settings";
import type { SettingsStore } from "../settings/settingsStore";
import type { UndergroundAdvice } from "./logic/recommendation/model/types/undergroundAdvice";
import type { UndergroundAdvisor } from "./logic/recommendation/recommendation";
import type { UndergroundPanels } from "./ui/undergroundPanels";

/**
 * Expeditions that start and end are noticed at once. This is for what the page doesn't tell: a Pokémon that was caught or
 * got stronger meanwhile, and a new day.
 */
const REFRESH_MILLISECONDS: number = 10_000;

/**
 * Works out the teams while the player looks at the expeditions of the Underground, before the popup for choosing one is opened, and rests otherwise.
 */
export class UndergroundRecommendations {
  private readonly screen: UndergroundScreen = new UndergroundScreen(() => {
    this.advisor?.allowRetry();
    this.update();
  });
  private readonly popup: TeamPopup = new TeamPopup(
    () => {
      this.panels?.showRecommendation();
    },
    () => {
      this.lookAtSaveForPopup();
    },
  );
  private readonly loadedParts: LoadedOnce<void> = new LoadedOnce(() => this.loadParts());
  private advisor?: UndergroundAdvisor;
  private panels?: UndergroundPanels;
  private refresh?: ReturnType<typeof setInterval>;

  /** Those that count for the popup, and don't change while it is open. Nothing until they were read for the first time. */
  private settings?: Settings;

  constructor(
    private readonly context: ContentScriptContext,
    private readonly store: SettingsStore,
  ) {}

  start(): void {
    // The new start is then there before the player opens the popup.
    const stopWatching: () => void = this.store.watch(() => {
      this.update();
    });
    this.context.onInvalidated(() => {
      this.screen.stop();
      this.advisor?.stop();
      this.rest();
      // Last, because the browser can refuse it once the extension is gone, and the rest has to be cleaned up anyway.
      stopWatching();
    });
    this.screen.start();
  }

  private update(): void {
    if (!this.isNeeded()) {
      this.rest();
      return;
    }

    this.refresh ??= setInterval(() => {
      this.update();
    }, REFRESH_MILLISECONDS);
    this.popup.start();
    this.panels?.showKnownAdvice();
    void this.showAdvice();
  }

  /** What the popup shows at once can be as old as the last look. This costs next to nothing when the save is still the same. */
  private lookAtSaveForPopup(): void {
    const head: Element | undefined = this.popup.getHead();

    if (head !== undefined && getSlotOfPopup(head) !== undefined) {
      void this.showAdvice(true);
    }
  }

  /** Not while the player looks at something else, or when the extension was reloaded or removed. */
  private isNeeded(): boolean {
    return !this.context.isInvalid && this.screen.isShowingExpeditions();
  }

  private rest(): void {
    clearInterval(this.refresh);
    this.refresh = undefined;
    this.popup.stop();
    this.panels?.clear();
  }

  private async showAdvice(popupWasOpened: boolean = false): Promise<void> {
    try {
      await this.loadedParts.get();
    } catch (error) {
      // There is no place to say so on the page, and the next look tries again.
      logOnce("The recommendations for the Underground could not be started.", error);
      return;
    }

    // The popup can be open already when the extension starts.
    if (this.settings === undefined || popupWasOpened || this.popup.getHead() === undefined) {
      this.settings = await this.store.read();
    }

    if (!this.isNeeded()) {
      return;
    }

    const { advisor, panels }: UndergroundRecommendations = this;
    // It can have begun before the player left the screen and came back.
    this.showSearch();
    const advice: UndergroundAdvice | undefined = await advisor?.getAdvice(
      getSaveText(),
      getGameDay(new Date()),
      this.settings.highestLootLossPercent,
    );

    // Asked once more, because the player may have left the screen while the teams were being chosen.
    if (advisor !== undefined && advice !== undefined && this.isNeeded()) {
      panels?.show(advice, advisor.getOwnedPokemon());
    }
  }

  private showSearch(): void {
    if (this.isNeeded()) {
      this.panels?.showSearch(this.advisor?.getSearch());
    }
  }

  /**
   * What works with the game's data waits until the expeditions are opened for the first time.
   * `import()` saves no reading, because the build makes one script of everything. It only puts off what a file does when it starts.
   */
  private async loadParts(): Promise<void> {
    await pause();
    const advisorFile: typeof import("./logic/recommendation/recommendation") =
      await import("./logic/recommendation/recommendation");
    await pause();
    const panelsFile: typeof import("./ui/undergroundPanels") = await import("./ui/undergroundPanels");

    // The extension can have been reloaded or removed during the pauses, and nobody would tell these panels to go away.
    if (this.context.isInvalid) {
      return;
    }

    this.panels = await panelsFile.UndergroundPanels.create(this.context, this.screen, this.popup);
    this.advisor = new advisorFile.UndergroundAdvisor(
      () => {
        this.update();
      },
      () => {
        this.showSearch();
      },
    );
  }
}
