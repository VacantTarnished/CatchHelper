import type { TeamEstimate } from "../estimates/model/types/teamEstimate";
import type { OwnedPokemon } from "../game/save/model/interfaces/ownedPokemon";
import type { FightSave } from "../game/save/model/interfaces/fightSave";
import { isCount } from "../game/screens/count";
import { logOnce } from "../logging/logOnce";
import type { Portions } from "../pacing/portions";
import { createFightId } from "../teamRow/fightId";
import type { OpenFight } from "../teamRow/model/interfaces/openFight";
import type { LeagueChoice } from "./model/interfaces/leagueChoice";

/** The sheet of a league in its Elite tiers that is open on the game's map, behind the popup. */
const SHEET_SELECTOR: string = "#screen-map.active .pg-info .lg-elite";
const TEAM_BUTTON_SELECTOR: string = "[data-lg-team]";
/** The button that starts the fight. Only it says which tier is next. */
const START_BUTTON_SELECTOR: string = "[data-league][data-tier]";
/** The picture in the head of the popup. Other fights have another one. */
const PICTURE_SELECTOR: string = '.evt-leg img[src*="master-ball"]';

/** The popup is open for the next Elite tier of a league. */
export function findLeagueFight(head: Element): OpenFight | undefined {
  const sheet: Element | null = document.querySelector(SHEET_SELECTOR);
  const choice: LeagueChoice | undefined =
    sheet === null || head.querySelector(PICTURE_SELECTOR) === null ? undefined : readChoice(sheet);

  return (
    choice && {
      id: createFightId("league", choice),
      findTeam: async (save: FightSave, portions: Portions, onSearch: () => void): Promise<readonly OwnedPokemon[]> => {
        const { findLeagueTeam }: typeof import("./logic/leagueTeam") = await import("./logic/leagueTeam");

        return findLeagueTeam(choice, save, portions, onSearch);
      },
      estimateTeam: async (
        save: FightSave,
        team: readonly OwnedPokemon[],
        portions: Portions,
      ): Promise<TeamEstimate> => {
        const { estimateLeague }: typeof import("./logic/leagueEstimate") = await import("./logic/leagueEstimate");

        return estimateLeague(choice, save, team, portions);
      },
    }
  );
}

/** Nothing when the game has changed how it marks the fight. */
function readChoice(sheet: Element): LeagueChoice | undefined {
  const region: string | undefined = sheet.querySelector<HTMLElement>(TEAM_BUTTON_SELECTOR)?.dataset["lgTeam"];
  const start: DOMStringMap | undefined = sheet.querySelector<HTMLElement>(START_BUTTON_SELECTOR)?.dataset;
  const tier: number = Number(start?.["tier"]);

  if (region === undefined || region !== start?.["league"] || !isCount(tier)) {
    logOnce("The game marks the fights of the Elite League in another way, so there is no recommended team for it.");

    return undefined;
  }

  return { region, tier };
}
