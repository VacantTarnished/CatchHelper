import type { DummyFight } from "./model/interfaces/dummyFight.ts";
import { createPopupHead } from "./sheets.ts";

const TEAM_SIZE: number = 6;
/** The game's zone of a chapter's Mega Raid has this number plus the id of the Mega. */
const FIRST_RAID_ZONE: number = 9_000_000;
const MEGA_SLOWBRO: number = 70801;
const PRIMAL_GROUDON: number = 73831;
const UNKNOWN: number = 99999;
/** So the game marks the fights for catching the boss, plain and shiny. */
const CATCHING_STEP: number = 7;
const CATCHING_SHINY_STEP: number = 6;

/** The Mega Raids of the chapters and the weekly Legendary Mega Raid, as the game marks them. */
export const MEGA_RAIDS: Readonly<Record<string, DummyFight>> = {
  megaRaid: createChapterRaid("Mega Slowbro, Mega Raid in a chapter", MEGA_SLOWBRO, ""),
  shinyMegaRaid: createChapterRaid("Shiny Mega Slowbro, Mega Raid in a chapter", MEGA_SLOWBRO, "shiny/"),
  unknownMegaRaid: createChapterRaid("A Mega Raid that is not in the data (no row)", UNKNOWN, ""),
  legendaryMegaRaidCatch: createWeeklyRaid("Primal Groudon, catching it", CATCHING_STEP),
  legendaryMegaRaid1: createWeeklyRaid("Primal Groudon, Elite I", 1),
  legendaryMegaRaid5: createWeeklyRaid("Primal Groudon, Elite V", 5),
  legendaryMegaRaidShiny: createWeeklyRaid("Primal Groudon, catching the shiny one", CATCHING_SHINY_STEP),
};

function createChapterRaid(label: string, bossId: number, pictureFolder: string): DummyFight {
  const zoneId: number = FIRST_RAID_ZONE + bossId;

  return {
    label,
    screen: "map",
    sheet: `<div class="pg-info"><div class="mp-det ch-det">
      <div class="mp-hero"><span class="faces"><span class="mp-ev ev-big">
        <img src="data:,assets/pokemon/art/${pictureFolder}${bossId}.gif" alt=""></span></span></div>
      <h3>${label}</h3>
      <div class="dc-sec lz-team"><button class="lz-mons" data-lz-team="${zoneId}" data-opens-popup>Choose the team</button></div></div></div>`,
    popupHead: createPopupHead(label, bossId),
    size: TEAM_SIZE,
    teamKey: `zone:${zoneId}`,
  };
}

/** Stands in a drawer on the right of the raids' screen. */
function createWeeklyRaid(label: string, step: number): DummyFight {
  return {
    label,
    screen: "raid",
    sheet: `<div id="raid-root"><div class="rh-pn" data-pn="mega"><div class="pg-info rh-pane"><div id="mega-root" class="rh-pn-box">
      <div class="mp-det mr-card"><h3>${label}</h3>
      <div class="dc-sec lz-team"><button class="lz-mons" data-mr-team="${PRIMAL_GROUDON}" data-mr-tier="${step}" data-opens-popup>Choose the team</button></div></div></div></div></div></div>`,
    popupHead: createPopupHead(label, PRIMAL_GROUDON),
    size: TEAM_SIZE,
    teamKey: `zone:${PRIMAL_GROUDON}`,
  };
}
