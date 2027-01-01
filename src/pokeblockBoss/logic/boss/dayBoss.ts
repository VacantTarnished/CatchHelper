import type { PokeblockBar } from "../../../game/data/bosses/model/interfaces/pokeblockBar";
import type { PokeblockOpponent } from "../../../game/data/bosses/model/interfaces/pokeblockOpponent";
import { POKEBLOCK_FIGHT } from "../../../game/data/bosses/pokeblockFight";
import { RULES, SPECIES } from "../../../game/data/gameData";
import type { Species } from "../../../game/data/model/interfaces/species";
import { getMove } from "../../../game/moves/moveByKey";
import { Stat } from "../../../game/stats/model/enums/stat";
import { USUAL_FACTOR } from "../../../game/stats/usualFactor";
import type { DayChoice } from "../../model/interfaces/dayChoice";
import type { BossBar } from "./model/interfaces/bossBar";
import type { DayBoss } from "./model/interfaces/dayBoss";

/** The game's formulas take a level for a share of this. */
const FULL_LEVEL: number = 100;
/** What every Pokémon has besides what its species and its level give it. */
const STAT_START: number = 5;
const HIT_POINTS_START: number = 10;
/** By the picture of a taste the stat that it belongs to. */
const STATS_BY_ITEM: ReadonlyMap<string, Stat> = new Map(Object.entries(POKEBLOCK_FIGHT.statsByItem));

/** Nothing when the game's data doesn't know this boss or this taste. */
export function createDayBoss({ bossId, item }: DayChoice): DayBoss | undefined {
  const { bosses, itemOfAllTastes, bars, barsOfAllTastes, timeBetweenStrikes }: typeof POKEBLOCK_FIGHT =
    POKEBLOCK_FIGHT;
  const opponent: PokeblockOpponent | undefined = bosses.find(({ id }: PokeblockOpponent) => id === bossId);
  const species: Species | undefined = SPECIES.get(bossId);
  const hasAllTastes: boolean = item === itemOfAllTastes;
  const likedStat: Stat | undefined = STATS_BY_ITEM.get(item);

  if (opponent === undefined || species === undefined || (likedStat === undefined && !hasAllTastes)) {
    return undefined;
  }

  return {
    types: species.types,
    bars: (hasAllTastes ? barsOfAllTastes : bars).map((bar: PokeblockBar) => createBar(species, bar, likedStat)),
    moves: opponent.moves.map((key: string) => ({
      move: getMove(key),
      hitsAll: POKEBLOCK_FIGHT.movesThatHitAll.includes(key),
    })),
    timeBetweenStrikes: timeBetweenStrikes / getLikedFactor(Stat.Speed, likedStat),
  };
}

/** For the console, when `createDayBoss` has nothing. */
export function describeUnknownBoss({ bossId, item }: DayChoice): string {
  return `The game's data doesn't know the Pokéblock Boss ${bossId} with ${item}, so there is no team for it.`;
}

function createBar(species: Species, { level, rank, hitPointFactor }: PokeblockBar, likedStat?: Stat): BossBar {
  const [hitPoints = 0, attack = 0, defense = 0, specialAttack = 0, specialDefense = 0]: readonly number[] =
    species.stats;
  const sum: number = species.stats.reduce((total: number, base: number) => total + base, 0);
  const share: number = POKEBLOCK_FIGHT.sumOfBaseStats / sum;
  const growth: number = RULES.rankFactor ** rank;
  const raiseToLevel: (base: number) => number = (base: number) => Math.floor((2 * base * share * level) / FULL_LEVEL);
  const calculateStat: (base: number, stat: Stat) => number = (base: number, stat: Stat) =>
    Math.floor((raiseToLevel(base) + STAT_START) * growth * getLikedFactor(stat, likedStat));

  return {
    level,
    rank,
    hitPoints: Math.round(
      Math.floor((raiseToLevel(hitPoints) + level + HIT_POINTS_START) * growth) *
        POKEBLOCK_FIGHT.hitPointFactor *
        hitPointFactor,
    ),
    stats: {
      attack: calculateStat(attack, Stat.Attack),
      defense: calculateStat(defense, Stat.Defense),
      specialAttack: calculateStat(specialAttack, Stat.SpecialAttack),
      specialDefense: calculateStat(specialDefense, Stat.SpecialDefense),
    },
  };
}

function getLikedFactor(stat: Stat, likedStat: Stat | undefined): number {
  return stat === likedStat ? POKEBLOCK_FIGHT.likedStatFactor : USUAL_FACTOR;
}
