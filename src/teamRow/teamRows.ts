import type { ContentScriptContext } from "wxt/utils/content-script-context";
import { getSaveText } from "../game/save/saveText";
import { TeamPopup } from "../game/screens/teamPopup";
import { LoadedOnce } from "../loading/loadedOnce";
import { logOnce } from "../logging/logOnce";
import { pause } from "../pacing/portions";
import type { Settings } from "../settings/model/interfaces/settings";
import type { SettingsStore } from "../settings/settingsStore";
import { createEmptyContent } from "./emptyContent";
import { LastRow } from "./lastRow";
import type { OpenFight } from "./model/interfaces/openFight";
import type { OpenedFight } from "./model/interfaces/openedFight";
import type { ShownRow } from "./model/interfaces/shownRow";
import type { FindFight } from "./model/types/findFight";
import type { RowPanel } from "./ui/rowPanel";

/**
 * Shows the recommended team below the places of the game's popup for choosing one, in every fight that one of the given functions recognizes.
 * The team is worked out when the popup is opened, unless it is known from the last time, and what is being worked out ends when the popup is closed.
 */
export class TeamRows {
  private readonly popup: TeamPopup = new TeamPopup(() => {
    this.lookForFight();
    this.update();
  });
  private readonly lastRow: LastRow = new LastRow();
  private readonly loadedPanel: LoadedOnce<RowPanel | undefined> = new LoadedOnce(() => this.createPanel());
  private panel?: RowPanel;
  /** Nothing while the popup is closed, or when there is no team to show in it. */
  private content?: ShownRow;
  private lentHavePlaces: boolean = false;
  private search: AbortController = new AbortController();
  /** Of the fight that the row is for. Nothing while the popup is closed or open for a fight without a row. */
  private fightId?: string;

  constructor(
    private readonly context: ContentScriptContext,
    private readonly fightFinders: readonly FindFight[],
    private readonly settings: SettingsStore,
  ) {}

  start(): void {
    this.context.onInvalidated(() => {
      this.popup.stop();
      this.forgetTeam();
      this.lastRow.forget();
    });
    this.popup.start();
    // It can be open already when the extension is reloaded.
    this.lookForFight();
  }

  /**
   * Runs at every click too, because the game can open the popup for another fight while it is open. The second shield of the world boss is
   * another fight with every bar that breaks, and its old team would be a wrong one.
   */
  private lookForFight(): void {
    const head: Element | undefined = this.popup.getHead();
    const fight: OpenFight | undefined = head && this.findFight(head);

    if (fight?.id === this.fightId) {
      return;
    }

    this.forgetTeam();
    this.fightId = fight?.id;

    if (fight !== undefined) {
      this.search = new AbortController();
      this.lentHavePlaces = fight.lentHavePlaces === true;
      void this.showTeam(fight, this.search.signal);
    }
  }

  private findFight(head: Element): OpenFight | undefined {
    for (const find of this.fightFinders) {
      const fight: OpenFight | undefined = find(head);

      if (fight !== undefined) {
        return fight;
      }
    }

    return undefined;
  }

  /**
   * Once it is sure that there will be a team, the row is there with places for it, so that nothing in the popup moves when the team comes, or
   * a moment later how well it does. Before that it isn't, because a fight that isn't known, or a player without Pokémon, gets none.
   */
  private async showTeam(fight: OpenFight, signal: AbortSignal): Promise<void> {
    try {
      this.panel = await this.loadedPanel.get();
      signal.throwIfAborted();
      await pause();
      const { findRowContent }: typeof import("./foundTeam") = await import("./foundTeam");
      const settings: Settings = await this.settings.read();
      signal.throwIfAborted();
      const opened: OpenedFight = { fight, saveText: getSaveText(), settings };
      await findRowContent(opened, this.lastRow, signal, (content: ShownRow | undefined) => {
        this.show(content);
      });
    } catch (error) {
      if (!signal.aborted) {
        logOnce("The recommended team could not be worked out.", error);
        this.show({ ...createEmptyContent(fight, false), owned: [] });
      }
    }
  }

  /**
   * What works with the game's data waits until it is needed for the first time.
   * `import()` saves no reading, because the build makes one script of everything. It only puts off what a file does when it starts.
   * There is no panel for an extension that was reloaded or removed meanwhile, because nobody would tell it to go away.
   */
  private async createPanel(): Promise<RowPanel | undefined> {
    const panelFile: typeof import("./ui/rowPanel") = await import("./ui/rowPanel");

    return this.context.isInvalid ? undefined : panelFile.RowPanel.create(this.context);
  }

  private show(content: ShownRow | undefined): void {
    this.content = content;
    this.update();
  }

  /** Runs at every click in the popup. It puts the row back where it belongs and colors it, and works nothing out. */
  private update(): void {
    const below: Element | undefined = this.content && this.popup.getElementBelowTeam();

    if (this.content === undefined || below === undefined) {
      this.panel?.hide();
    } else {
      this.panel?.show(this.content, below, this.popup.getPickedUids(!this.lentHavePlaces));
    }
  }

  /** For a popup that was closed, or that is for another fight now. What was worked out for it stays in `lastRow`, in case the player opens it again. */
  private forgetTeam(): void {
    this.search.abort();
    this.content = undefined;
    this.fightId = undefined;
    this.panel?.hide();
  }
}
