import { getParisDay } from "../../testPage/saves/madeUpSaves";

/** When the made-up saves of these tests are from. */
export const NOW: Date = new Date("2026-12-27T12:00:00Z");
export const TODAY: string = getParisDay(NOW);
export const TOMORROW: string = "2026-12-28";
