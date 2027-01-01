import type { ContentScriptContext } from "wxt/utils/content-script-context";
import type { Language } from "../../game/data/model/types/language";
import type { OwnedPokemon } from "../../game/save/model/interfaces/ownedPokemon";
import { compareTeam } from "../../picks/comparedTeam";
import { takeVersionsFrom } from "../../switches/versions";
import memberStyles from "../../ui/members.css?inline";
import { PanelName } from "../../ui/model/enums/panelName";
import { Panel } from "../../ui/panel";
import { markMembers } from "../../ui/pickMarks";
import rowStyles from "../../ui/teamRow.css?inline";
import type { ShownRow } from "../model/interfaces/shownRow";
import { drawRow } from "./rowView";

/** The row in the game's page. */
export class RowPanel {
  private constructor(private readonly panel: Panel) {}

  static async create(context: ContentScriptContext): Promise<RowPanel> {
    return new RowPanel(await Panel.create(context, PanelName.TeamRow, memberStyles + rowStyles));
  }

  /** Draws only new content, and changes nothing but colors otherwise. Without knowing who is picked there are no colors. */
  show(content: ShownRow, elementAfter: Element, pickedUids: readonly string[] | undefined): void {
    const shown: HTMLElement = this.panel.show(elementAfter, content, (language: Language) =>
      drawRow(content, language),
    );
    // Whoever is recommended with other switches is the right one to pick before the player has made them.
    const team: OwnedPokemon[] = takeVersionsFrom(content.owned, content.team);
    markMembers(shown, pickedUids && compareTeam(team, pickedUids, content.owned));
  }

  hide(): void {
    this.panel.hide();
  }
}
