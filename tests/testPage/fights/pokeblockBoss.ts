import type { DummyFight } from "./model/interfaces/dummyFight.ts";

const TEAM_SIZE: number = 10;
const PELIPPER: number = 279;
const SNORLAX: number = 143;
const UNKNOWN: number = 99999;
const BITTER: string = "taste-bitter";
const ALL_TASTES: string = "mystery-candy";

/** The Pokéblock Boss, as the game marks it. Which Pokémon it is stands only in the address of its picture. */
export const POKEBLOCK_BOSSES: Readonly<Record<string, DummyFight>> = {
  pokeblock: createBoss("Pokéblock Boss: Pelipper, bitter", `art/${PELIPPER}.gif`, BITTER),
  pokeblockStill: createBoss("Pokéblock Boss: Snorlax, bitter, still picture", `art/still/${SNORLAX}.png`, BITTER),
  pokeblockWeekend: createBoss("Pokéblock Boss: Snorlax, all tastes", `${SNORLAX}.png?i=2012`, ALL_TASTES),
  unknownPokeblock: createBoss("Pokéblock Boss that is not in the data (no row)", `art/${UNKNOWN}.gif`, BITTER),
  unknownTaste: createBoss("Pokéblock Boss with an unknown taste (no row)", `art/${PELIPPER}.gif`, "taste-salty"),
};

function createBoss(label: string, picture: string, item: string): DummyFight {
  return {
    label,
    screen: "raid",
    sheet: `<div id="raid-root"><div class="rh-pn" data-pn="bloc"><div class="pg-info"><div id="bloc-root" class="rh-pn-box">
      <h3>${label}</h3><div class="bb-st"><div class="bb-boss"><img src="assets/pokemon/${picture}" alt=""></div></div>
      <button class="btn" data-bb-team data-opens-popup>Choose the team</button></div></div></div></div>`,
    popupHead: `<span class="evt-leg"><img src="assets/items/${item}.png" alt=""></span><h2>Team · Pokéblock Boss</h2>`,
    size: TEAM_SIZE,
    teamKey: "bloc",
  };
}
