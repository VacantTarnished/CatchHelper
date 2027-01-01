import type { AnyNode } from "acorn";
import type { PokeblockBar } from "../../../src/game/data/bosses/model/interfaces/pokeblockBar.ts";
import type { PokeblockFight } from "../../../src/game/data/bosses/model/interfaces/pokeblockFight.ts";
import type { PokeblockOpponent } from "../../../src/game/data/bosses/model/interfaces/pokeblockOpponent.ts";
import { Stat } from "../../../src/game/stats/model/enums/stat.ts";
import { toFields, toListOfFields, toNumber, toNumbers, toText, toTexts } from "../gameCode/checkedConversions.ts";
import type { Fields } from "../gameCode/model/types/fields.ts";
import type { GameValue } from "../gameCode/model/types/gameValue.ts";
import { createSettingReader } from "../gameCode/settings.ts";
import { ITEM_OF_ALL_TASTES, ITEM_OF_TASTE, POKEBLOCK_CONSTANTS } from "../rules/pokeblockFormulas.ts";

/** The stats that a taste can raise. */
const STATS_WITH_TASTE: readonly Stat[] = [
  Stat.Attack,
  Stat.Defense,
  Stat.SpecialAttack,
  Stat.SpecialDefense,
  Stat.Speed,
];
/** What the game leaves out for a bar without a rank, and for one with the usual HP. */
const NO_RANK: number = 0;
const USUAL_HIT_POINTS: number = 1;

/** The Pokéblock Boss: its bars, the Pokémon that take turns in being it, and how fast both sides attack. */
export function readPokeblockFight(game: AnyNode): PokeblockFight {
  const settings: Fields = toFields(createSettingReader(game)("BLOC_BOSS"), "the settings of the Pokéblock Boss");
  const settingsOfAllTastes: Fields = toFields(settings["MULTI"], "the Pokéblock Boss with all tastes");
  const readNumber: (name: string) => number = (name: string) =>
    toNumber(settings[name], `${name} of the Pokéblock Boss`);

  return {
    ...POKEBLOCK_CONSTANTS,
    teamSize: readNumber("TEAM"),
    duration: readNumber("RIPOSTE_S"),
    timeBetweenAttacks: readNumber("HIT_S"),
    timeBetweenSpecials: readNumber("SPECIAL_S"),
    specialFactor: readNumber("SPECIAL_X"),
    timeBetweenStrikes: readNumber("BOSS_S"),
    strikeOnAllFactor: readNumber("SPREAD_X"),
    movesThatHitAll: toTexts(settings["SPREAD"], "the Pokéblock Boss's moves that hit all"),
    teamDamageFactor: readNumber("TEAM_K"),
    bossDamageFactor: readNumber("BOSS_K"),
    sumOfBaseStats: readNumber("BST"),
    hitPointFactor: readNumber("HP_K"),
    likedStatFactor: 1 + readNumber("LIKE"),
    statsByItem: readStatsByItem(game),
    itemOfAllTastes: ITEM_OF_ALL_TASTES,
    bars: readBars(settings["STEPS"]),
    barsOfAllTastes: readBars(settingsOfAllTastes["STEPS"]),
    bosses: readBosses(settings),
  };
}

function readStatsByItem(game: AnyNode): Record<string, Stat> {
  const flavors: Fields = toFields(createSettingReader(game)("TASTES", "FLAVORS"), "the names of the tastes");

  return Object.fromEntries(
    STATS_WITH_TASTE.map((stat: Stat) => [ITEM_OF_TASTE + toText(flavors[stat], `the taste of ${stat}`), stat]),
  );
}

function readBars(bars: GameValue): PokeblockBar[] {
  return toListOfFields(bars, "the bars of the Pokéblock Boss", "a bar of the Pokéblock Boss").map((bar: Fields) => ({
    level: toNumber(bar["lv"], "the level of a bar of the Pokéblock Boss"),
    rank: toNumber(bar["r"] ?? NO_RANK, "the rank of a bar of the Pokéblock Boss"),
    hitPointFactor: toNumber(bar["hp"] ?? USUAL_HIT_POINTS, "the HP of a bar of the Pokéblock Boss"),
  }));
}

function readBosses(settings: Fields): PokeblockOpponent[] {
  const moves: Fields = toFields(settings["MOVES"], "the moves of the Pokéblock Boss");

  return toNumbers(settings["BOSSES"], "the Pokémon that can be the Pokéblock Boss").map((id: number) => ({
    id,
    moves: toTexts(moves[id], `the moves of ${id} as the Pokéblock Boss`),
  }));
}
