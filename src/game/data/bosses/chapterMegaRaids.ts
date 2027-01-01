import data from "../../generated/gameData.json";
import type { ChapterMegaRaid } from "./model/interfaces/chapterMegaRaid";
import type { ChapterMegaRaids } from "./model/interfaces/chapterMegaRaids";

const { raids, shinyStatFactor }: ChapterMegaRaids = data.bosses.chapterMegaRaids;
const RAIDS: ReadonlyMap<number, ChapterMegaRaid> = new Map(raids.map((raid: ChapterMegaRaid) => [raid.bossId, raid]));

export const SHINY_BOSS_STAT_FACTOR: number = shinyStatFactor;

/** Nothing for a raid that the game has added since the data was made. */
export function findChapterMegaRaid(bossId: number): ChapterMegaRaid | undefined {
  return RAIDS.get(bossId);
}
