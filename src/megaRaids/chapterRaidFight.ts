import type { FightSave } from "../game/save/model/interfaces/fightSave";
import { createFightId } from "../teamRow/fightId";
import type { BossFight } from "../teamRow/model/interfaces/bossFight";
import type { OpenFight } from "../teamRow/model/interfaces/openFight";
import type { BossTask } from "../teams/model/interfaces/bossTask";
import type { ChapterRaidChoice } from "./model/interfaces/chapterRaidChoice";
import type { OpenRaid } from "./model/interfaces/openRaid";
import { findOpenRaid, openRaidFight } from "./openRaid";

/** The sheet of a chapter on the game's map. It has this button only while a Mega Raid is there. */
const SHEET_SELECTOR: string = "#screen-map.active .pg-info .mp-det.ch-det";
const TEAM_BUTTON_SELECTOR: string = `${SHEET_SELECTOR} [data-lz-team]`;
/** The large picture of the boss. Its address is the only place where the sheet says that the boss is a shiny. */
const SHINY_PICTURE_SELECTOR: string = `${SHEET_SELECTOR} .faces img[src*="/shiny/"]`;

/** The popup is open for the Mega Raid of a chapter. */
export function findChapterRaidFight(head: Element): OpenFight | undefined {
  const raid: OpenRaid | undefined = findOpenRaid(head, TEAM_BUTTON_SELECTOR);

  if (raid === undefined) {
    return undefined;
  }

  const choice: ChapterRaidChoice = {
    bossId: raid.bossId,
    shiny: document.querySelector(SHINY_PICTURE_SELECTOR) !== null,
  };

  const loadTask: BossFight["loadTask"] = async (save: FightSave): Promise<BossTask | undefined> => {
    const { createChapterRaidTask }: typeof import("./logic/chapterRaidTask") = await import("./logic/chapterRaidTask");

    return createChapterRaidTask(choice, save);
  };

  return openRaidFight({ id: createFightId("chapterRaid", choice), loadTask, speedCounts: true }, choice.bossId);
}
