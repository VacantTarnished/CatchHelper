import type { Language } from "../../game/data/model/types/language";
import { createElement } from "../../ui/elements";
import {
  APP_NAME,
  FASTEST_TEAM,
  FASTEST_TEAM_EXPLANATION,
  LOOT_LOSS,
  LOOT_LOSS_EXPLANATION,
  NOT_SAVED_SENTENCE,
} from "../../ui/texts";
import type { Settings } from "../model/interfaces/settings";
import type { ShownSettings } from "../model/interfaces/shownSettings";
import { DEFAULT_SETTINGS } from "../settings";
import { keepKeysInside } from "./keysKeptInside";
import { PercentField } from "./percentField";

const CHECKED_ATTRIBUTE: string = "aria-checked";
const CHECKED: string = "true";

/** Our page with the settings. It is drawn once, and `show` then changes only what is different, so that the player's focus stays where it is. */
export class SettingsPage {
  readonly element: HTMLElement = createElement("div", "page");
  private readonly fastestTeam: HTMLElement = createElement("button", "row");
  private readonly lootLoss: PercentField;
  private readonly problem: HTMLElement = createElement("p", "problem");

  constructor(
    private readonly language: Language,
    private readonly onChange: (change: Partial<Settings>) => void,
  ) {
    this.lootLoss = new PercentField(DEFAULT_SETTINGS.highestLootLossPercent, (highestLootLossPercent: number) => {
      onChange({ highestLootLossPercent });
    });
    // Older versions of Firefox don't know `role` as a property.
    this.problem.setAttribute("role", "alert");
    const card: HTMLElement = createElement("div", "card");
    card.append(this.drawFastestTeam(), this.drawLootLoss());
    this.element.lang = language;
    this.element.append(createElement("h3", "heading", APP_NAME), card, this.problem);
    keepKeysInside(this.element);
  }

  /** The one from which Tab leaves the page. */
  get lastControl(): HTMLElement {
    return this.lootLoss.input;
  }

  private drawFastestTeam(): HTMLElement {
    const row: HTMLElement = this.fastestTeam;
    row.setAttribute("type", "button");
    row.setAttribute("role", "switch");
    const name: string = FASTEST_TEAM[this.language];
    row.append(
      drawText("fastest-team", name, FASTEST_TEAM_EXPLANATION[this.language], row),
      createElement("span", "switch"),
    );
    row.addEventListener("click", () => {
      this.onChange({ fastestTeam: row.getAttribute(CHECKED_ATTRIBUTE) !== CHECKED });
    });

    return row;
  }

  private drawLootLoss(): HTMLElement {
    const { element, input }: PercentField = this.lootLoss;
    const row: HTMLElement = createElement("div", "row");
    row.append(drawText("loot-loss", LOOT_LOSS[this.language], LOOT_LOSS_EXPLANATION[this.language], input), element);

    return row;
  }

  show({ settings, unsaved }: ShownSettings): void {
    this.fastestTeam.setAttribute(CHECKED_ATTRIBUTE, String(settings.fastestTeam));
    this.lootLoss.show(settings.highestLootLossPercent);
    this.problem.textContent = unsaved ? NOT_SAVED_SENTENCE[this.language] : "";
  }

  /** For a page that goes away. A field that goes away with the focus in it may not be told. */
  finish(): void {
    this.lootLoss.finish();
  }
}

/** The name and the explanation of a control, for the screen reader too. */
function drawText(id: string, name: string, explanation: string, control: HTMLElement): HTMLElement {
  const text: HTMLElement = createElement("span", "text");
  const nameElement: HTMLElement = createElement("b", "", name);
  const explanationElement: HTMLElement = createElement("small", "", explanation);
  nameElement.id = id;
  explanationElement.id = `${id}-explanation`;
  text.append(nameElement, explanationElement);
  control.setAttribute("aria-labelledby", nameElement.id);
  control.setAttribute("aria-describedby", explanationElement.id);

  return text;
}
