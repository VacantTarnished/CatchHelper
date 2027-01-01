import data from "../generated/gameData.json";
import type { Condition } from "./model/enums/condition";
import type { FightRules } from "./model/interfaces/fightRules";
import type { FightTimes } from "./model/interfaces/fightTimes";
import type { Move } from "./model/interfaces/move";
import type { PowerRule } from "./model/interfaces/powerRule";
import type { Region } from "./model/interfaces/region";
import type { Rules } from "./model/interfaces/rules";
import type { SideEffect } from "./model/interfaces/sideEffect";
import type { Species } from "./model/interfaces/species";
import type { StatusMove } from "./model/interfaces/statusMove";
import type { Theme } from "./model/interfaces/theme";
import type { MoveNumbers } from "./model/types/moveNumbers";
import type { StatusMoveNumbers } from "./model/types/statusMoveNumbers";

/** How the data file writes that something is so, such as that a move uses the attack and not the special attack. */
const YES: number = 1;

const POWER_RULES: ReadonlyMap<string, PowerRule> = new Map(
  Object.entries(data.powerRules as Record<string, PowerRule>),
);

/** How many numbers an attack of a species takes up. */
export const ATTACK_FIELDS: number = 2;
export const RULES: Rules = data.rules;
export const FIGHT_RULES: FightRules = data.fightRules;
export const FIGHT_TIMES: FightTimes = data.fightTimes;
/** The slots of the Underground that a player can have at most. */
export const MOST_SLOTS: number = RULES.freeSlots + RULES.expeditionsPerBoughtSlot.length;
/** Every player can start an expedition on it, so the game doesn't list it among the others (`RULES.startFloors`). */
export const FIRST_FLOOR: number = 1;
/** The key of each type at its position, as the game's page names it. */
export const TYPE_KEYS: readonly string[] = data.types;
/** How well an attacking type (first position) does against a defending one (second position). */
export const TYPE_CHART: readonly (readonly number[])[] = data.typeChart;
export const MOVES: readonly Move[] = (data.moves as unknown as MoveNumbers[]).map(toMove);
export const STATUS_MOVES: readonly StatusMove[] = (data.statusMoves as unknown as StatusMoveNumbers[]).map(
  ([key, type, condition, chance]: StatusMoveNumbers) => ({
    key,
    type,
    chance,
    // The script that makes the data file knows no other conditions than ours.
    conditions: [condition as Condition],
  }),
);
export const REGIONS: readonly Region[] = data.regions;
export const THEMES: ReadonlyMap<string, Theme> = new Map(data.themes.map((theme: Theme) => [theme.key, theme]));
/** For a few Pokémon the ids of others that the game never lets into the same team, although their groups differ. */
export const KEPT_APART: ReadonlyMap<number, ReadonlySet<number>> = groupPartners(data.keptApart);
export const SPECIES: ReadonlyMap<number, Species> = new Map(
  (data.pokemon as Species[]).map((species: Species) => [species.id, species]),
);

function toMove([
  key,
  type,
  physical,
  strength,
  sameTypeStrength,
  power,
  accuracy,
  hits = [],
  hasDrawnHits,
  conditions,
  chance = 0,
]: MoveNumbers): Move {
  return {
    key,
    type,
    physical: physical === YES,
    strength,
    sameTypeStrength,
    power,
    accuracy,
    hits: hits.length > 0 ? hits : [power],
    hasDrawnHits: hasDrawnHits === YES,
    sideEffect: toSideEffect(conditions, chance),
    powerRule: POWER_RULES.get(key),
  };
}

function toSideEffect(conditions: readonly string[] | undefined, chance: number): SideEffect | undefined {
  // The script that makes the data file knows no other conditions than ours.
  return conditions && { conditions: conditions as readonly Condition[], chance };
}

function groupPartners(pairs: readonly (readonly number[])[]): Map<number, Set<number>> {
  const partners: Map<number, Set<number>> = new Map();

  for (const [one = 0, other = 0] of pairs) {
    partners.set(one, (partners.get(one) ?? new Set()).add(other));
    partners.set(other, (partners.get(other) ?? new Set()).add(one));
  }

  return partners;
}
