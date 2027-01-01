import type { ContentScriptContext } from "wxt/utils/content-script-context";
import type { OptionsPlaces } from "../../game/screens/model/interfaces/optionsPlaces";
import type { Language } from "../../game/data/model/types/language";
import { createElement } from "../../ui/elements";
import { PanelName } from "../../ui/model/enums/panelName";
import { Panel } from "../../ui/panel";
import entryStyles from "../../ui/settingsEntry.css?inline";
import pageStyles from "../../ui/settingsPage.css?inline";
import type { Settings } from "../model/interfaces/settings";
import type { ShownSettings } from "../model/interfaces/shownSettings";
import { drawEntry, markEntry } from "./entryView";
import { SettingsPage } from "./settingsPage";

const TAB_KEY: string = "Tab";
/** The clicks and touches in our own controls, which the game's popup must not take for its own. */
const POINTER_EVENTS: string[] = [
  "click",
  "pointerdown",
  "pointerup",
  "mousedown",
  "mouseup",
  "touchstart",
  "touchend",
];
/** What the panels are drawn for never changes. What is chosen is only marked in them. */
const UNCHANGING: object = {};

/**
 * Our entry in the game's popup with its settings, and our page, which lies over that of the game. The game's page stays as it is below ours.
 * Behind it stands an element without anything to see, so that Tab goes on from our page to what comes after both, and back.
 */
export class SettingsPanels {
  /** Only while it is open. */
  private ownPage?: SettingsPage;
  private endContent?: HTMLElement;
  private leaving: boolean = false;

  private constructor(
    private readonly entry: Panel,
    private readonly page: Panel,
    private readonly end: Panel,
    private readonly onChoice: () => void,
    private readonly onChange: (change: Partial<Settings>) => void,
  ) {}

  static async create(
    context: ContentScriptContext,
    onChoice: () => void,
    onChange: (change: Partial<Settings>) => void,
  ): Promise<SettingsPanels> {
    return new SettingsPanels(
      await Panel.create(context, PanelName.SettingsEntry, entryStyles, POINTER_EVENTS),
      await Panel.create(context, PanelName.SettingsPage, pageStyles, POINTER_EVENTS),
      await Panel.create(context, PanelName.SettingsEnd, pageStyles),
      onChoice,
      onChange,
    );
  }

  /** The page only with settings to show in it. */
  show(places: OptionsPlaces, shown: ShownSettings | undefined): void {
    const entry: HTMLElement = this.entry.show(places.entryBelow, UNCHANGING, () => drawEntry(this.onChoice));
    markEntry(entry, shown !== undefined, places);

    if (shown === undefined) {
      this.hidePage();
    } else {
      this.showPage(places, shown);
    }
  }

  hide(): void {
    this.entry.hide();
    this.hidePage();
  }

  /** What still stands in the field counts, because the player has closed the popup or the page with it. */
  private hidePage(): void {
    this.ownPage?.finish();
    this.ownPage = undefined;
    this.page.hide();
    this.end.hide();
  }

  private showPage({ page, foot }: OptionsPlaces, shown: ShownSettings): void {
    const content: HTMLElement = this.page.show(page, UNCHANGING, (language: Language) =>
      this.drawPageWithWayOut(language),
    );
    this.endContent = this.end.show(foot, UNCHANGING, () => this.drawEnd());
    content.style.left = `${page.offsetLeft}px`;
    content.style.top = `${page.offsetTop}px`;
    content.style.width = `${page.offsetWidth}px`;
    content.style.height = `${page.offsetHeight}px`;
    this.ownPage?.show(shown);
  }

  private drawPageWithWayOut(language: Language): HTMLElement {
    const page: SettingsPage = new SettingsPage(language, this.onChange);
    this.ownPage = page;
    // Without a place for the focus in the page, a click beside its controls would lead Tab out of the popup.
    page.element.tabIndex = -1;
    page.element.addEventListener("keydown", ({ key, shiftKey, target }: KeyboardEvent) => {
      if (key === TAB_KEY && !shiftKey && target === page.lastControl) {
        this.leavePage();
      }
    });

    return page.element;
  }

  /** The browser then goes on from the end, so that the game's page below ours is left out. */
  private leavePage(): void {
    this.leaving = true;
    this.endContent?.querySelector<HTMLElement>("div")?.focus();
    this.leaving = false;
  }

  private drawEnd(): HTMLElement {
    const end: HTMLElement = createElement("div", "end");
    end.tabIndex = 0;
    end.addEventListener("focus", () => {
      if (!this.leaving) {
        this.ownPage?.lastControl.focus();
      }
    });

    return end;
  }
}
