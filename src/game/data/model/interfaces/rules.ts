/** The game's numbers that our formulas use. */
export interface Rules {
  maxLevel: number;
  maxRank: number;
  rankFactor: number;
  hpLevelScale: number;
  hpLevelMax: number;
  hpBoost: number;
  levelGap: number;
  tasteMax: number;
  tasteCap: number;
  tasteLinearShare: number;
  tasteDislike: number;
  shinyBonusMax: number;
  shinyBonusSteps: number;
  /** What each form of Arceus that the player has at the highest rank adds to the stats of every own Arceus, and all of them together. */
  arceusFormBonus: number;
  allArceusFormsBonus: number;
  guardFactor: number;
  teamSize: number;
  expeditionsPerDay: number;
  /** How many expeditions a day each slot adds that the player buys, in the order in which they are bought. */
  expeditionsPerBoughtSlot: readonly number[];
  freeSlots: number;
  /** The level of the opponents on floor 1. It rises with every floor up to the highest one. */
  opponentLevelStart: number;
  opponentLevelsPerFloor: number;
  opponentRanksFrom: number;
  floorsPerOpponentRank: number;
  /** By which share all stats of the opponents grow on every floor once they have the highest rank. */
  opponentGrowthPerFloor: number;
  /** Beyond this floor more than one wild Pokémon can come. */
  extraOpponentsFrom: number;
  mostExtraOpponentsFrom: number;
  mostExtraOpponents: number;
  guardEvery: number;
  campChance: number;
  lastFloor: number;
  /** Where a run can start besides floor 1, once the player has reached that floor. */
  startFloors: readonly number[];
  /** By the floor a run starts on what its loot is multiplied with. A floor that isn't named has no bonus. */
  startBonuses: Readonly<Record<string, number>>;
  struggleStrength: number;
}
