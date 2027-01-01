import type { ContentScriptContext } from "wxt/utils/content-script-context";
import type { Language } from "../../game/data/model/types/language";
import type { OpenCard } from "../../game/screens/model/interfaces/openCard";
import styles from "../../ui/leveling.css?inline";
import { PanelName } from "../../ui/model/enums/panelName";
import { Panel } from "../../ui/panel";
import type { LevelingAdvice } from "../model/interfaces/levelingAdvice";
import { drawAdvice } from "./levelingView";

/** What is said about leveling on the game's card of a Pokémon. */
export class LevelingPanel {
  private constructor(private readonly panel: Panel) {}

  static async create(context: ContentScriptContext): Promise<LevelingPanel> {
    return new LevelingPanel(await Panel.create(context, PanelName.Leveling, styles));
  }

  /** Below the buttons of the candies, or a warning below that for a higher rank, which are at the end of the card. There is never something for both. */
  show(advice: LevelingAdvice, { element, candies }: OpenCard): void {
    const onlyWarning: boolean = advice.losesEvolution && advice.plan === undefined;
    this.panel.showAtEnd(onlyWarning ? element : candies, advice, (language: Language) => drawAdvice(advice, language));
  }

  hide(): void {
    this.panel.hide();
  }
}
