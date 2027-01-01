import { createShinyRaidFight } from "../../fights/fightKinds";
import type { FightKind } from "../../fights/model/interfaces/fightKind";
import { toTypeFactors } from "../../fights/typeFactors";
import type { ShinyRaidRules } from "../../game/data/bosses/model/interfaces/shinyRaidRules";
import { SHINY_RAID_RULES } from "../../game/data/bosses/shinyRaids";
import type { Species } from "../../game/data/model/interfaces/species";

const NOT_ADJUSTED: number = 1;
/** What the damage of every type is multiplied with that the weather doesn't change. */
const USUAL_DAMAGE: number = 1;

/** The fight against this Pokémon as the boss of a shiny raid. Nothing for a weather that the game's data doesn't know in a raid. */
export function createRaidKind(boss: Species, weather: string | undefined): FightKind | undefined {
  const typeFactors: ReadonlyMap<number, number> | undefined =
    weather === undefined ? new Map() : findTypeFactors(weather, boss);

  return typeFactors && createShinyRaidFight({ ...calculateStrength(boss), typeFactors });
}

/** The game balances its bosses: those with low base stats get more hit points and power. */
function calculateStrength({ id, stats }: Species): { hitPoints: number; power: number } {
  const rules: ShinyRaidRules = SHINY_RAID_RULES;
  const statTotal: number = stats.reduce((sum: number, stat: number) => sum + stat, 0);
  const share: number = rules.statTotal / statTotal;
  const adjustment: number = rules.adjustments[id] ?? NOT_ADJUSTED;

  return {
    hitPoints: rules.hitPoints * share ** rules.hitPointExponent * adjustment,
    power: rules.power * share ** rules.powerExponent * adjustment,
  };
}

function findTypeFactors(weather: string, { types }: Species): Map<number, number> | undefined {
  const pairs: readonly (readonly number[])[] | undefined = SHINY_RAID_RULES.weathers[weather];

  if (pairs === undefined) {
    return undefined;
  }

  const factors: Map<number, number> = toTypeFactors(pairs);

  for (const type of types) {
    factors.set(type, (factors.get(type) ?? USUAL_DAMAGE) * SHINY_RAID_RULES.ownTypeFactor);
  }

  return factors;
}
