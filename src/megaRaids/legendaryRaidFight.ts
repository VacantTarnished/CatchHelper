import type { FightSave } from "../game/save/model/interfaces/fightSave";
import { isCount } from "../game/screens/count";
import { logOnce } from "../logging/logOnce";
import { createFightId } from "../teamRow/fightId";
import { createHighestTier, HIGHEST_TIER } from "../teamRow/highestTier";
import type { BossFight } from "../teamRow/model/interfaces/bossFight";
import type { OpenFight } from "../teamRow/model/interfaces/openFight";
import type { BossTask } from "../teams/model/interfaces/bossTask";
import type { LegendaryRaidChoice } from "./model/interfaces/legendaryRaidChoice";
import type { OpenRaid } from "./model/interfaces/openRaid";
import { findOpenRaid, openRaidFight } from "./openRaid";

/** In the drawer of the weekly raid, which the game takes out of the page when it is closed. */
const TEAM_BUTTON_SELECTOR: string = "#screen-raid.active #mega-root [data-mr-team]";

/** The game counts the fights that let the player catch the boss like tiers, behind the five real ones. */
const CATCHING_SHINY_STEP: number = 6;
const CATCHING_STEP: number = 7;
const LOWEST_TIER: number = 1;

/** The popup is open for the weekly Legendary Mega Raid. */
export function findLegendaryRaidFight(head: Element): OpenFight | undefined {
  const raid: OpenRaid | undefined = findOpenRaid(head, TEAM_BUTTON_SELECTOR);
  const choice: LegendaryRaidChoice | undefined = raid && readChoice(raid);

  if (choice === undefined) {
    return undefined;
  }

  const loadTaskOf: (fight: LegendaryRaidChoice) => BossFight["loadTask"] =
    (fight: LegendaryRaidChoice) =>
    async (save: FightSave): Promise<BossTask | undefined> => {
      const { createLegendaryRaidTask }: typeof import("./logic/legendaryRaidTask") =
        await import("./logic/legendaryRaidTask");

      return createLegendaryRaidTask(fight, save);
    };

  return openRaidFight(
    {
      id: createFightId("legendaryRaid", choice),
      loadTask: loadTaskOf(choice),
      highestTier: createHighestTier(choice, loadTaskOf),
      speedCounts: choice.shiny,
    },
    choice.bossId,
  );
}

function readChoice({ button, bossId }: OpenRaid): LegendaryRaidChoice | undefined {
  const step: number = Number(button.dataset["mrTier"]);

  if (!isCount(step) || step > CATCHING_STEP) {
    logOnce(
      "The game marks the tier of the Legendary Mega Raid in another way, so there is no recommended team for it.",
    );
    return undefined;
  }

  switch (step) {
    case CATCHING_STEP:
      return { bossId, tier: LOWEST_TIER, shiny: false };
    case CATCHING_SHINY_STEP:
      return { bossId, tier: HIGHEST_TIER, shiny: true };
    default:
      return { bossId, tier: step, shiny: false };
  }
}
