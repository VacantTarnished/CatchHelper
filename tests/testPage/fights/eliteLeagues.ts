import type { DummyFight } from "./model/interfaces/dummyFight.ts";
import { createItemPicture, createMapSheet } from "./sheets.ts";

const TEAM_SIZE: number = 6;

/** The leagues in their Elite tiers on the game's map. */
export const ELITE_LEAGUES: Readonly<Record<string, DummyFight>> = {
  league: createLeague("Elite League of Kanto, tier I", "kanto", 1),
  leagueUnova: createLeague("Elite League of Unova, tier V", "unova", 5),
  leagueKalos: createLeague("Elite League of Kalos, tier III", "kalos", 3),
  unknownLeague: createLeague("A league that is not in the data (no row)", "alola", 1),
  unknownTier: createLeague("Elite League of Kanto, a tier that is not in the data (no row)", "kanto", 6),
};

function createLeague(label: string, region: string, tier: number): DummyFight {
  return {
    label,
    screen: "map",
    sheet: createMapSheet({
      title: label,
      className: "ch-det lg-elite",
      attributes: `data-lg-team="${region}"`,
      start: `<div class="mp-act"><button class="mp-go" data-league="${region}" data-tier="${tier}">Fight</button></div>`,
    }),
    popupHead: `${createItemPicture("master-ball")}<h2>Team · Elite League</h2>`,
    size: TEAM_SIZE,
    teamKey: `league:${region}`,
  };
}
