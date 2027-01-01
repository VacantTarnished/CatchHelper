import type { TeamEstimate } from "../estimates/model/types/teamEstimate";
import type { OwnedPokemon } from "../game/save/model/interfaces/ownedPokemon";
import type { FightSave } from "../game/save/model/interfaces/fightSave";
import type { Portions } from "../pacing/portions";
import { createFightId } from "../teamRow/fightId";
import type { OpenFight } from "../teamRow/model/interfaces/openFight";

/** The factory's drawer that is open on the game's page for raids, behind the popup. */
const TEAM_BUTTON_SELECTOR: string = "#screen-raid.active #candy-root [data-cr-team]";
/** The type of the day in the head of the popup. It is missing until the game has loaded the day. */
const TYPE_SELECTOR: string = ".evt-meta [data-type]";
/** The picture in the head of the popup. Other fights on the same page have another one. */
const PICTURE_SELECTOR: string = '.evt-leg img[src*="rare-candy"]';

/** The popup is open for the Candy Factory, on a day whose type the game shows. */
export function findCandyFight(head: Element): OpenFight | undefined {
  const type: string | undefined = head.querySelector<HTMLElement>(TYPE_SELECTOR)?.dataset["type"];

  if (
    type === undefined ||
    head.querySelector(PICTURE_SELECTOR) === null ||
    document.querySelector(TEAM_BUTTON_SELECTOR) === null
  ) {
    return undefined;
  }

  return {
    id: createFightId("candyFactory", { type }),
    findTeam: async (save: FightSave, portions: Portions, onSearch: () => void): Promise<readonly OwnedPokemon[]> => {
      const { findCandyTeam }: typeof import("./logic/candyTeam") = await import("./logic/candyTeam");

      return findCandyTeam(type, save, portions, onSearch);
    },
    estimateTeam: async (_: FightSave, team: readonly OwnedPokemon[], portions: Portions): Promise<TeamEstimate> => {
      const { estimateCandyFloors }: typeof import("./logic/candyEstimate") = await import("./logic/candyEstimate");

      return estimateCandyFloors(type, team, portions);
    },
  };
}
