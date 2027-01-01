import type { ContentScriptContext } from "wxt/utils/content-script-context";
import type { ShadowRootContentScriptUi } from "wxt/utils/content-script-ui/shadow-root";
import { createShadowRootUi } from "wxt/utils/content-script-ui/shadow-root";
import type { Language } from "../game/data/model/types/language";
import { getShownLanguage } from "./language";
import type { PanelName } from "./model/enums/panelName";
import hostStyles from "./panel.css?inline";

/**
 * An element of our own in the game's page. It lives in a shadow root and stands right before one of the game's elements or at
 * the end of one, in the normal flow of the page. Elements like this one are all that CatchHelper shows in the page.
 */
export class Panel {
  private shown?: object;

  private constructor(private readonly ui: ShadowRootContentScriptUi<void>) {}

  /** The game's own listeners are not told of `eventsKeptInside`, for a panel that the player can click. */
  static async create(
    context: ContentScriptContext,
    name: PanelName,
    styles: string,
    eventsKeptInside: string[] = [],
  ): Promise<Panel> {
    const ui: ShadowRootContentScriptUi<void> = await createShadowRootUi(context, {
      name,
      position: "inline",
      css: hostStyles + styles,
      isolateEvents: eventsKeptInside,
      onMount: () => undefined,
    });
    ui.uiContainer.className = "panel";

    return new Panel(ui);
  }

  /**
   * Changes the page only where something is different, so it can be called at any time. It draws only when it is given another
   * object than before, and compares nothing inside of it: the advisor gives the same objects as long as nothing has changed.
   * Gives the element with the content, for what changes without drawing anew.
   */
  show(elementAfter: Element, toShow: object, draw: (language: Language) => Node): HTMLElement {
    this.drawIfNew(toShow, draw);

    if (this.ui.shadowHost.nextElementSibling !== elementAfter) {
      elementAfter.before(this.ui.shadowHost);
    }

    return this.ui.uiContainer;
  }

  /** The same for a place below everything else in one of the game's elements. */
  showAtEnd(container: Element, toShow: object, draw: (language: Language) => Node): void {
    this.drawIfNew(toShow, draw);

    if (container.lastElementChild !== this.ui.shadowHost) {
      container.append(this.ui.shadowHost);
    }
  }

  private drawIfNew(toShow: object, draw: (language: Language) => Node): void {
    if (toShow !== this.shown) {
      const language: Language = getShownLanguage();
      // Chinese and Japanese share characters that each of them draws in its own way.
      this.ui.uiContainer.lang = language;
      this.ui.uiContainer.replaceChildren(draw(language));
      this.shown = toShow;
    }
  }

  hide(): void {
    this.ui.shadowHost.remove();
    // It holds all that the player owns.
    this.shown = undefined;
  }
}
