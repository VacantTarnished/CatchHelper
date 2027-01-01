import type { CheckedRules } from "./model/types/checkedRules.ts";
import type { CheckedSettings } from "./model/types/checkedSettings.ts";

/**
 * The game's numbers that the extension's formulas use, as they were when the formulas were written. When the game
 * changes one, this script stops: look whether the formula still holds, then change the number here.
 */
export const RULES: CheckedRules = {
  maxLevel: 100,
  maxRank: 5,
  rankFactor: 1.15,
  hpLevelScale: 1.5,
  hpLevelMax: 2.5,
  hpBoost: 1.1,
  levelGap: 1.06,
  tasteMax: 25,
  tasteCap: 0.2,
  tasteLinearShare: 0.4,
  tasteDislike: 0.2,
  shinyBonusMax: 0.2,
  shinyBonusSteps: 10,
  arceusFormBonus: 0.01,
  allArceusFormsBonus: 0.2,
  guardFactor: 2,
  teamSize: 3,
  expeditionsPerDay: 8,
  expeditionsPerBoughtSlot: [1, 1, 0],
  freeSlots: 1,
  opponentLevelStart: 30,
  opponentLevelsPerFloor: 0.7,
  opponentRanksFrom: 100,
  floorsPerOpponentRank: 50,
  opponentGrowthPerFloor: 0.01,
  extraOpponentsFrom: 250,
  mostExtraOpponentsFrom: 400,
  mostExtraOpponents: 2,
  guardEvery: 10,
  campChance: 0.17,
  lastFloor: 1000,
  startFloors: [25, 50, 75, 100, 150],
  startBonuses: { 50: 1.05, 75: 1.1, 100: 1.15, 150: 1.3 },
};

/** Where each rule stands among the game's settings. */
export const PLACES_OF_RULES: Record<keyof CheckedRules, string> = {
  maxLevel: "MAX_LEVEL",
  maxRank: "UNDERGROUND.RANK_MAX",
  rankFactor: "UNDERGROUND.RANK_STAT",
  hpLevelScale: "HP_LEVEL_SCALE",
  hpLevelMax: "HP_LEVEL_MAX",
  hpBoost: "HP_BOOST",
  levelGap: "LEVEL_GAP",
  tasteMax: "TASTES.MAX",
  tasteCap: "TASTES.CAP",
  tasteLinearShare: "TASTES.LIN",
  tasteDislike: "TASTES.DIS0",
  shinyBonusMax: "SHINY_DEX.MAX",
  shinyBonusSteps: "SHINY_DEX.STEPS",
  arceusFormBonus: "ARCEUS_FORM_STAT",
  allArceusFormsBonus: "ARCEUS_ALL_STAT",
  guardFactor: "UNDERGROUND.GUARD_MULT",
  teamSize: "UNDERGROUND.TEAM",
  expeditionsPerDay: "UNDERGROUND.PER_DAY",
  expeditionsPerBoughtSlot: "UNDERGROUND.PER_BOUGHT",
  freeSlots: "UNDERGROUND.SLOTS",
  opponentLevelStart: "UNDERGROUND.LV0",
  opponentLevelsPerFloor: "UNDERGROUND.STEP",
  opponentRanksFrom: "UNDERGROUND.FOE_RANKS.FROM",
  floorsPerOpponentRank: "UNDERGROUND.FOE_RANKS.EVERY",
  opponentGrowthPerFloor: "UNDERGROUND.FOE_RANKS.AFTER",
  extraOpponentsFrom: "UNDERGROUND.EXTRA_FIGHTS.FROM",
  mostExtraOpponentsFrom: "UNDERGROUND.EXTRA_FIGHTS.TO",
  mostExtraOpponents: "UNDERGROUND.EXTRA_FIGHTS.MAX",
  guardEvery: "UNDERGROUND.GUARD_EVERY",
  campChance: "UNDERGROUND.CAMP",
  lastFloor: "UNDERGROUND.FLOORS",
  startFloors: "UNDERGROUND.START_FLOORS",
  startBonuses: "UNDERGROUND.START_BONUS",
};

/** A guard is one of so many: the strongest ones of the region. Only this script needs it. */
export const GUARD_POOL: number = 10;

/** What the extension has no number for, because it only holds as long as it stays like this. */
export const SETTINGS: CheckedSettings = {
  "UNDERGROUND.GUARD_POOL": GUARD_POOL,
  // No move gives HP back to the one who uses it.
  DRAIN: {},
  TYPE_EFF_MIN: 0,
  // A small team makes a boss as angry as a full one.
  "LEGEND_ZONE.RAGE_TEAM": true,
  // How much the strength of the team makes a boss stronger. With any other number it would be a power of it.
  "LEGEND_ZONE.AURA": 1,
  "RAID.AURA": 1,
  // The team of a shiny raid: two of the player's, one of them a legendary at most, and helpers whose stats nothing changes.
  "RAID.LEVEL": 100,
  "RAID.MINE": 2,
  "RAID.LEGENDS": 1,
  "RAID.BOT_STATS": 1,
  // One legendary in a team at most, as the extension's own rules for these fights say (`ELITE_RULES`).
  "ELITE.LEGENDS": 1,
  // What an Elite boss is multiplied with by its tier, next to its stats.
  "ELITE.HP": { 1: 1, 2: 1, 3: 1, 4: 1, 5: 1 },
  "ELITE.POWER": { 1: 1, 2: 1, 3: 1, 4: 1, 5: 1 },
  "ELITE.LEAGUE.POWER": { 1: 1, 2: 1, 3: 1, 4: 1, 5: 1 },
  // The Mega Raid of a chapter is at the level of the player's best Pokémon, but not below this. As it is the highest level, it is always there.
  "ROAMING.MIN_LEVEL": RULES.maxLevel,
};
