import type { ContentScriptContext } from "wxt/utils/content-script-context";
import { MOST_SLOTS } from "../../game/data/gameData";
import type { Language } from "../../game/data/model/types/language";
import type { OwnedPokemon } from "../../game/save/model/interfaces/ownedPokemon";
import type { TeamPopup } from "../../game/screens/teamPopup";
import type { UndergroundScreen } from "../../game/screens/undergroundScreen";
import { getChosenFloor, getSlotOfPopup } from "../../game/screens/undergroundScreen";
import estimateStyles from "../../ui/estimate.css?inline";
import memberStyles from "../../ui/members.css?inline";
import { PanelName } from "../../ui/model/enums/panelName";
import { Panel } from "../../ui/panel";
import recommendationStyles from "../../ui/recommendation.css?inline";
import type { SlotSearch } from "../logic/recommendation/model/interfaces/slotSearch";
import type { TeamAdvice } from "../logic/recommendation/model/interfaces/teamAdvice";
import type { UndergroundAdvice } from "../logic/recommendation/model/types/undergroundAdvice";
import type { PopupContent } from "../logic/recommendation/model/types/popupContent";
import { comparePicks } from "../logic/recommendation/comparedPicks";
import { forgetCollectedTeams, getPopupContent, getTeamAway } from "../logic/recommendation/shownAdvice";
import { drawFloors } from "./floorsView";
import { drawPopupContent, markPicks } from "./recommendationView";

/**
 * What the player sees of the advice: the recommended team in the game's popup, for the slot that it is open for, and the
 * estimate in every slot whose team is away. Panels that have nothing to show are not in the page.
 */
export class UndergroundPanels {
  private advice?: UndergroundAdvice;
  private search?: SlotSearch;
  /** All that the player owns, to tell who is picked. */
  private owned: readonly OwnedPokemon[] = [];

  private constructor(
    private readonly screen: UndergroundScreen,
    private readonly popup: TeamPopup,
    private readonly recommendation: Panel,
    private readonly estimates: readonly Panel[],
  ) {}

  static async create(
    context: ContentScriptContext,
    screen: UndergroundScreen,
    popup: TeamPopup,
  ): Promise<UndergroundPanels> {
    const recommendation: Panel = await Panel.create(
      context,
      PanelName.Recommendation,
      memberStyles + recommendationStyles,
    );
    const estimates: Panel[] = await Promise.all(
      Array.from({ length: MOST_SLOTS }, () => Panel.create(context, PanelName.Estimate, estimateStyles)),
    );

    return new UndergroundPanels(screen, popup, recommendation, estimates);
  }

  show(advice: UndergroundAdvice, owned: readonly OwnedPokemon[]): void {
    this.advice = advice;
    this.search = undefined;
    this.owned = owned;
    this.showKnownAdvice();
  }

  /** What is known already stays until the search is over. */
  showSearch(search: SlotSearch | undefined): void {
    this.search = search;
    this.showRecommendation();
  }

  /** Puts what is known already where the page has a place for it now, such as no estimate in a slot that was just collected. */
  showKnownAdvice(): void {
    this.showRecommendation();
    this.advice = this.advice && forgetCollectedTeams(this.advice, (slot: number) => this.screen.isFree(slot));
    this.showEstimates();
  }

  /** Works with the advice that is known already, so that the popup has its team in the moment in which the game draws it. */
  showRecommendation(): void {
    const head: Element | undefined = this.popup.getHead();
    const slot: number | undefined = head && getSlotOfPopup(head);
    const content: PopupContent | undefined = getPopupContent(this.advice, slot, this.search);
    const below: Element | undefined = content && this.popup.getElementBelowRecommendation();

    if (slot === undefined || content === undefined || below === undefined) {
      this.recommendation.hide();
      return;
    }

    const shown: HTMLElement = this.recommendation.show(below, content, (language: Language) =>
      drawPopupContent(content, language),
    );

    if ("team" in content) {
      const pickedUids: readonly string[] | undefined = this.popup.getPickedUids();
      markPicks(shown, comparePicks(content, pickedUids, this.owned, getChosenFloor(slot)));
    }
  }

  /** Takes every panel out of the page and forgets the advice, because it can be out of date the next time. */
  clear(): void {
    this.advice = undefined;
    this.search = undefined;
    this.owned = [];
    this.showKnownAdvice();
  }

  private showEstimates(): void {
    for (const [slot, panel] of this.estimates.entries()) {
      const team: TeamAdvice | undefined = getTeamAway(this.advice, slot);
      const button: Element | undefined = team && this.screen.getButtonPlaceOfExpedition(slot);

      if (team === undefined || button === undefined) {
        panel.hide();
      } else {
        panel.show(button, team, (language: Language) => drawFloors(team.floors, "estimate", language));
      }
    }
  }
}
