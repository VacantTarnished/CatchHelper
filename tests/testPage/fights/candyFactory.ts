import type { DummyFight } from "./model/interfaces/dummyFight.ts";
import { createItemPicture } from "./sheets.ts";

const TEAM_SIZE: number = 6;

/** The Candy Factory in its drawer on the game's page for raids, by the type of the day. */
export const CANDY_FACTORY: Readonly<Record<string, DummyFight>> = {
  candy: createDay("Candy Factory, day of Steel", "steel"),
  candyNormal: createDay("Candy Factory, day of Normal", "normal"),
  candyWater: createDay("Candy Factory, day of Water", "water"),
  candyDragon: createDay("Candy Factory, day of Dragon", "dragon"),
  candyNoDay: createDay("Candy Factory before the day is loaded (no row)"),
  candyUnknown: createDay("Candy Factory, a type that is not in the data (no row)", "sound"),
};

function createDay(label: string, type?: string): DummyFight {
  const day: string =
    type === undefined ? "" : `Type of the day <span class="type sm" data-type="${type}">${type}</span>`;

  return {
    label,
    screen: "raid",
    sheet: `<div class="rh-pn"><div class="pg-info"><div id="candy-root" class="rh-pn-box"><h3>${label}</h3><p>${day}</p>
      <div class="cr-slots"><button class="cr-slot free" data-cr-team data-opens-popup>Choose the team</button></div></div></div></div>`,
    popupHead: `${createItemPicture("rare-candy")}<h2>Team · Candy Factory</h2><span class="evt-meta">${day}</span>`,
    size: TEAM_SIZE,
    teamKey: "candy",
  };
}
