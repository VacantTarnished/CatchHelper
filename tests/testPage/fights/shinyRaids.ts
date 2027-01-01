import type { SavedPokemon } from "../saves/model/interfaces/savedPokemon.ts";
import type { DummyFight } from "./model/interfaces/dummyFight.ts";
import { createPopupHead } from "./sheets.ts";

const PLACES: number = 6;
const OWN_PLACES: number = 2;
const EXEGGCUTE: number = 102;
const TYRANITAR: number = 248;
const MILOTIC: number = 350;
const UNKNOWN: number = 99999;
const SNORLAX: number = 143;
const GYARADOS: number = 130;

/** The shiny raids of the day. The sheets of all regions are open at once, and one of them is still locked. */
export const SHINY_RAIDS: Readonly<Record<string, DummyFight>> = {
  shinyRaid: createRaid("Shiny raid against Exeggcute, in the sun", EXEGGCUTE, "sun"),
  shinyRaidLent: {
    ...createRaid("The same with two Pokémon lent by friends", EXEGGCUTE, "sun"),
    lent: [SNORLAX, GYARADOS].map(lend),
  },
  shinyRaidCalm: createRaid("Shiny raid without a weather, as on a theme day", EXEGGCUTE),
  unknownRaid: createRaid("Shiny raid against a Pokémon that is not in the data (no row)", UNKNOWN),
};

function createRaid(label: string, bossId: number, weather?: string): DummyFight {
  return {
    label,
    screen: "raid",
    sheet: `<div id="chroma-root"><div class="rc-list">${createLockedSheet()}
      ${createSheet("johto", TYRANITAR, "sand", "")}${createSheet("kanto", bossId, weather, "data-opens-popup")}</div></div>`,
    popupHead: createPopupHead(`Raid vs ${bossId}`, bossId),
    size: PLACES,
    ownPlaces: OWN_PLACES,
    teamKey: "raid:kanto",
  };
}

function createSheet(region: string, bossId: number, weather: string | undefined, attributes: string): string {
  const chip: string = weather === undefined ? "" : `<span data-cond="${weather}"><b>${weather}</b></span>`;

  return `<div class="mp-det rc-det" data-rc="${region}">${createPicture(bossId, "")}
    <div class="mp-chips"><span>Lv. <b>100</b> max</span>${chip}</div>
    <div class="dc-sec rc-sec"><button class="rc-grp" data-raid-edit="${region}" ${attributes}>Choose the team (${region})</button></div></div>`;
}

/** The game has the picture of the boss there too, as a dark shape. */
function createLockedSheet(): string {
  return `<div class="mp-det rc-det lock">${createPicture(MILOTIC, "sil")}<h3>???</h3></div>`;
}

function createPicture(bossId: number, className: string): string {
  return `<div class="mp-hero rc-hero"><span class="faces ${className}"><img class="art" src="assets/pokemon/art/shiny/${bossId}.gif" alt=""></span></div>`;
}

function lend(id: number, index: number): SavedPokemon {
  return {
    uid: `f:made-up:${index}`,
    id,
    level: 100,
    xp: 0,
    shiny: false,
    reg: "kanto",
    where: "",
    caughtAt: 0,
  };
}
