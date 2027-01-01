import type { ChapterMegaRaid } from "./chapterMegaRaid";

/** All Mega Raids of the chapters. */
export interface ChapterMegaRaids {
  /** What all stats of a boss are multiplied with when it is a shiny. */
  shinyStatFactor: number;
  raids: readonly ChapterMegaRaid[];
}
