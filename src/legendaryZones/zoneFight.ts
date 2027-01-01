import type { FightSave } from "../game/save/model/interfaces/fightSave";
import { isCount } from "../game/screens/count";
import { logOnce } from "../logging/logOnce";
import { openBossFight } from "../teamRow/bossFight";
import { createFightId } from "../teamRow/fightId";
import { createHighestTier } from "../teamRow/highestTier";
import type { BossFight } from "../teamRow/model/interfaces/bossFight";
import type { OpenFight } from "../teamRow/model/interfaces/openFight";
import { readBossId, showsBoss } from "../teamRow/popupBoss";
import type { BossTask } from "../teams/model/interfaces/bossTask";
import type { ZoneChoice } from "./model/interfaces/zoneChoice";

/** The sheet of a legendary that is open on the game's map, behind the popup. Those of the chapters have a class more. */
const TEAM_BUTTON_SELECTOR: string = "#screen-map.active .pg-info .mp-det:not(.ch-det) [data-lz-team]";
/** How the button is marked for the shiny Elite. The others don't have the mark at all. */
const SHINY_MARK: string = "1";

/** The popup is open for a legendary in its zone, or for one of its Elite tiers I to V or the shiny one behind them. */
export function findZoneFight(head: Element): OpenFight | undefined {
  const button: HTMLElement | null = document.querySelector<HTMLElement>(TEAM_BUTTON_SELECTOR);
  const choice: ZoneChoice | undefined =
    button === null || !showsBoss(head) ? undefined : readChoice(button, readBossId(head));

  if (choice === undefined) {
    return undefined;
  }

  const loadTaskOf: (fight: ZoneChoice) => BossFight["loadTask"] =
    (fight: ZoneChoice) =>
    async (save: FightSave): Promise<BossTask | undefined> => {
      const { createZoneTask }: typeof import("./logic/zoneTask") = await import("./logic/zoneTask");

      return createZoneTask(fight, save);
    };

  return openBossFight({
    id: createFightId("zone", choice),
    loadTask: loadTaskOf(choice),
    highestTier: createHighestTier(choice, loadTaskOf),
    speedCounts: choice.shiny,
    unknownFight: `The game's data doesn't know the fight in the legendary zone ${choice.zoneId}, so there is no team for it.`,
  });
}

/** Nothing when the game has changed how it marks the fight. */
function readChoice({ dataset: button }: HTMLElement, bossId: number | undefined): ZoneChoice | undefined {
  const zoneId: number = Number(button["lzTeam"]);
  const tier: number | undefined = button["lzTier"] === undefined ? undefined : Number(button["lzTier"]);
  const shinyMark: string | undefined = button["lzChroma"];
  const shiny: boolean = shinyMark === SHINY_MARK && tier !== undefined;
  const markIsKnown: boolean = shiny || shinyMark === undefined;

  if (!markIsKnown || bossId === undefined || ![zoneId, tier ?? 1].every(isCount)) {
    logOnce("The game marks the fight in a legendary zone in another way, so there is no recommended team for it.");

    return undefined;
  }

  return { zoneId, bossId, tier, shiny };
}
