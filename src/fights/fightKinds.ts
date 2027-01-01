import { FIGHT_RULES, RULES } from "../game/data/gameData";
import { CounterKind } from "./model/enums/counterKind";
import { StalemateRule } from "./model/enums/stalemateRule";
import { TeamStrengthEffect } from "./model/enums/teamStrengthEffect";
import type { BossKnobs } from "./model/interfaces/bossKnobs";
import type { BossRules } from "./model/interfaces/bossRules";
import type { EliteKnobs } from "./model/interfaces/eliteKnobs";
import type { FightKind } from "./model/interfaces/fightKind";
import type { LeagueKnobs } from "./model/interfaces/leagueKnobs";
import type { ShinyRaidKnobs } from "./model/interfaces/shinyRaidKnobs";

/** The game's own names for its kinds of fights, by which it lists how much of their damage opponents deal. */
const WILD: string = "wild";
const TRAINER: string = "trainer";
const STATIC: string = "static";

/** No weather and no night. */
const NO_TYPE_FACTORS: ReadonlyMap<number, number> = new Map();
/** Only an Elite boss gets conditions less often than others. */
const USUAL_CONDITION_CHANCE: number = 1;

/** One against one, one after the other. To the game every opponent there is one of a trainer, the wild ones too. */
export const UNDERGROUND_FIGHT: FightKind = {
  places: 1,
  doubleChance: 0,
  highestLevel: RULES.maxLevel,
  highestRank: RULES.maxRank,
  hasHitPointBoost: true,
  typeFactors: NO_TYPE_FACTORS,
  opponentDamage: getUsualDamage(TRAINER),
  stalemateRule: StalemateRule.Passed,
};

export const CANDY_FACTORY_FIGHT: FightKind = {
  ...UNDERGROUND_FIGHT,
  doubleChance: FIGHT_RULES.doubleChance,
  stalemateRule: StalemateRule.HealthierWins,
};

/** A legendary in its zone, and the capture fight of the weekly world boss. */
export function createZoneFight(knobs: BossKnobs): FightKind {
  const boss: BossRules = createBossRules(knobs, {
    hitPoints: FIGHT_RULES.zoneHitPoints,
    power: FIGHT_RULES.zonePower,
    teamStrengthEffect: TeamStrengthEffect.MoreHitPointsAndPower,
    counterKind: CounterKind.MiddleOfOwnTypes,
  });

  return { ...createBossFight(knobs, boss, STATIC), hasHitPointBoost: false };
}

/** A legendary in one of its Elite tiers, and the weekly Legendary Mega Raid. */
export function createEliteFight(knobs: EliteKnobs): FightKind {
  const { tier, burstMovesOfForms }: EliteKnobs = knobs;
  const boss: BossRules = {
    ...createBossRules(knobs, {
      hitPoints: FIGHT_RULES.eliteHitPoints,
      power: FIGHT_RULES.elitePower,
      teamStrengthEffect: TeamStrengthEffect.Nothing,
      counterKind: CounterKind.MiddleOfOwnTypes,
    }),
    hurtDivisor: getNumberOf(FIGHT_RULES.eliteHurtDivisors, tier),
    conditionChance: getNumberOf(FIGHT_RULES.eliteResistances, tier),
    burstMovesOfForms,
  };

  return {
    ...createBossFight(knobs, boss, STATIC),
    highestRank: tier,
    hasHitPointBoost: false,
    stalemateRule: StalemateRule.Lost,
  };
}

/** A Mega Raid on the way through a chapter. */
export function createChapterRaidFight(knobs: BossKnobs): FightKind {
  const boss: BossRules = createBossRules(knobs, {
    hitPoints: FIGHT_RULES.chapterRaidHitPoints,
    power: FIGHT_RULES.chapterRaidPower,
    teamStrengthEffect: TeamStrengthEffect.MoreHitPointsAndPower,
    counterKind: CounterKind.Weakest,
  });

  return createBossFight(knobs, boss, WILD);
}

export function createShinyRaidFight(knobs: ShinyRaidKnobs): FightKind {
  const boss: BossRules = createBossRules(knobs, {
    hitPoints: knobs.hitPoints,
    power: knobs.power,
    teamStrengthEffect: TeamStrengthEffect.MoreHitPoints,
    counterKind: CounterKind.Weakest,
  });

  return createBossFight(knobs, boss, STATIC);
}

/** One trainer of the Elite League. The Pokémon of a small team have more HP. */
export function createLeagueFight({ tier, power, members }: LeagueKnobs): FightKind {
  const missingMembers: number = Math.max(1, FIGHT_RULES.teamSize / members);

  return {
    ...UNDERGROUND_FIGHT,
    highestRank: tier,
    opponentDamage: FIGHT_RULES.leagueDamage * power,
    stalemateRule: StalemateRule.Lost,
    trainer: {
      hitPoints: FIGHT_RULES.leagueHitPoints * power * missingMembers ** FIGHT_RULES.leagueSmallTeamExponent,
      conditionChance: getNumberOf(FIGHT_RULES.eliteResistances, tier),
    },
  };
}

function createBossRules(
  { hitPoints, power, counterMove, burstMove }: BossKnobs,
  usual: Pick<BossRules, "hitPoints" | "power" | "teamStrengthEffect" | "counterKind">,
): BossRules {
  return {
    ...usual,
    hitPoints: hitPoints ?? usual.hitPoints,
    power: power ?? usual.power,
    counterMove,
    burstMove,
    hurtDivisor: FIGHT_RULES.bossHurtDivisor,
    conditionChance: USUAL_CONDITION_CHANCE,
  };
}

/** Against a boss the whole team fights at once. */
function createBossFight({ level, typeFactors }: BossKnobs, boss: BossRules, kindInGame: string): FightKind {
  return {
    places: FIGHT_RULES.teamSize,
    doubleChance: 0,
    highestLevel: level ?? RULES.maxLevel,
    highestRank: RULES.maxRank,
    hasHitPointBoost: true,
    typeFactors: typeFactors ?? NO_TYPE_FACTORS,
    opponentDamage: getUsualDamage(kindInGame),
    stalemateRule: StalemateRule.HealthierWins,
    boss,
  };
}

function getUsualDamage(kindInGame: string): number {
  return getNumberOf(FIGHT_RULES.damageOfOpponents, kindInGame);
}

function getNumberOf(numbers: Readonly<Record<string, number>>, name: string | number): number {
  const number: number | undefined = numbers[name];

  if (number === undefined) {
    throw new Error(`The rules of the fights have no number for "${name}".`);
  }

  return number;
}
