import { describe, expect, it } from "vitest";
import { readShinyRaids } from "../../../scripts/gameData/bosses/shinyRaids";
import { parseScript } from "../../../scripts/gameData/gameCode/codeSearch";
import type { ShinyRaidRules } from "../../../src/game/data/bosses/model/interfaces/shinyRaidRules";

const TYPES: readonly string[] = ["fire", "water"];
const FIRE: number = 0;
const WATER: number = 1;
const BOSS: string = "{HP:3,POWER:.7,BST_REF:500,HP_EXP:1.8,POWER_EXP:1,ADJ:{10:.9}}";
const PLACES: string = '{water:{scene:10,weather:"rain"},fire:{weather:"sun"},ghost:{scene:16},steel:{weather:"sun"}}';
/** The rest of the Pokédex, which the raids have no use for. */
const NO_FORMS: string =
  "t.TYPES={};t.KALOS={megas:[],forms:[]};t.SPECIALS=function(){const a=[]}();t.FORMS=function(){const a={},b={},c=[]}()";
/** Two regions: 1 evolves into 2, and that one into 4, which only the second region has. The reader wants to find Unown (201) too. */
const REGIONS: string = '{key:"kanto",dex:[1,3]},{key:"johto",dex:[4,201]}';
const POKEDEX: string = [
  makeUpPokemon(1),
  makeUpPokemon(2),
  makeUpPokemon(3, "legendary:!0"),
  makeUpPokemon(4),
  makeUpPokemon(5, "baby:!0"),
  makeUpPokemon(6, "mythical:!0"),
  makeUpPokemon(201),
].join();

function makeUpPokemon(id: number, more: string = ""): string {
  return `{id:${id},name:"Pokémon ${id}",types:["fire"],stats:{hp:1,atk:1,def:1,spa:1,spd:1,spe:1},learn:[],${more}}`;
}

function readRules(boss: string = BOSS): ShinyRaidRules {
  const weathers: string = "WEATHER:{TYPES:{rain:{damage:{water:1.1,fire:.9}},sun:{}}}";
  const helpers: string = "LENT:4,BOT_LEVEL:[97,100],BOT_RANK:[1,3]";
  const settings: string = `BASE_STATS:{},SHINY_STAT_BONUS:.5,${weathers},RAID:{BOSS:${boss},PLACES:${PLACES},WEATHER_BOOST:1.2,${helpers}}`;
  const pokemon: string = `t.POKEDEX=[${POKEDEX}];t.EVOLUTIONS={1:[{to:2,level:16}],2:[{to:4}]};t.STORY={REGIONS:[${REGIONS}]}`;

  return readShinyRaids(parseScript(`t.CONFIG={${settings}};${pokemon};${NO_FORMS}`), TYPES);
}

describe("readShinyRaids", () => {
  it("reads the rules for the strength of a boss", () => {
    expect(readRules()).toMatchObject({
      hitPoints: 3,
      power: 0.7,
      statTotal: 500,
      hitPointExponent: 1.8,
      powerExponent: 1,
      adjustments: { 10: 0.9 },
      statFactor: 1.5,
      ownTypeFactor: 1.2,
    });
  });

  it("reads what the weather of each place does, also when it does nothing by itself", () => {
    expect(readRules().weathers).toEqual({
      rain: [
        [WATER, 1.1],
        [FIRE, 0.9],
      ],
      sun: [],
    });
  });

  it("knows from whom the game takes the helpers: all up to the region that don't evolve there, and no legendary or baby", () => {
    expect(readRules().helpers).toEqual({
      count: 4,
      level: 99,
      rank: 2,
      pokemonByRegion: { kanto: [2], johto: [4, 201] },
    });
  });

  it("stops when a number is missing", () => {
    expect(() => readRules("{HP:3,POWER:.7,BST_REF:500,HP_EXP:1.8,ADJ:{}}")).toThrow("RAID.BOSS.POWER_EXP");
  });
});
