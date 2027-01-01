import { WORLD_BOSS } from "../../game/data/bosses/worldBoss";
import { TYPE_KEYS } from "../../game/data/gameData";
import type { OwnedPokemon } from "../../game/save/model/interfaces/ownedPokemon";
import type { FightSave } from "../../game/save/model/interfaces/fightSave";
import { calculateBattleStats, NO_TASTE } from "../../game/stats/battleStats";
import type { BattleStats } from "../../game/stats/model/interfaces/battleStats";
import { logOnce } from "../../logging/logOnce";
import type { Portions } from "../../pacing/portions";
import { getGroupKey } from "../../teams/teamRules";
import type { ShieldAttacker } from "../model/interfaces/shieldAttacker";
import { getFreeAttackers } from "./attackers";
import { chooseStrongestTeam } from "./strongestTeam";

const NO_TYPES: readonly number[] = [];

/** The strongest team against the first shield of the world boss, where types don't count. Empty when there is nobody to send. */
export async function findShieldTeam(
  save: FightSave,
  portions: Portions,
  onSearch?: () => void,
): Promise<OwnedPokemon[]> {
  return findStrongestTeam(save, save.uidsRestingFromFirstShield, NO_TYPES, portions, onSearch);
}

/**
 * The strongest team against the second shield. `typeKeys` are the types that do more damage to its present bar. Empty also when the game's data
 * doesn't know one of them, because the team would be a wrong one then.
 */
export async function findSecondShieldTeam(
  typeKeys: readonly string[],
  save: FightSave,
  portions: Portions,
  onSearch?: () => void,
): Promise<OwnedPokemon[]> {
  const unknown: string | undefined = typeKeys.find((key: string) => !TYPE_KEYS.includes(key));

  if (unknown !== undefined) {
    logOnce(`The game's data doesn't know the type "${unknown}", so there is no team for the second shield.`);

    return [];
  }

  const favoredTypes: number[] = typeKeys.map((key: string) => TYPE_KEYS.indexOf(key));

  return findStrongestTeam(save, save.uidsRestingFromSecondShield, favoredTypes, portions, onSearch);
}

/**
 * An attack is no fight: the damage goes by nothing but the strengths of the members and their types, so there is nothing to try out. Their moves don't count.
 */
async function findStrongestTeam(
  save: FightSave,
  resting: ReadonlySet<string> | undefined,
  favoredTypes: readonly number[],
  portions: Portions,
  onSearch?: () => void,
): Promise<OwnedPokemon[]> {
  if (resting === undefined) {
    logOnce("The save doesn't say in a known way who has attacked the world boss today, so there is no team for it.");

    return [];
  }

  // The event is in no region, so the rule about linked regions doesn't hold there.
  const free: OwnedPokemon[] = getFreeAttackers(save).filter(({ uid }: OwnedPokemon) => !resting.has(uid));

  if (free.length === 0) {
    return [];
  }

  onSearch?.();
  const attackers: ShieldAttacker[] = await portions.map(free, (pokemon: OwnedPokemon) => ({
    pokemon,
    group: getGroupKey(pokemon),
    strength: calculateShieldStrength(pokemon),
    favored: pokemon.species.types.some((type: number) => favoredTypes.includes(type)),
  }));
  const team: readonly ShieldAttacker[] = await chooseStrongestTeam(attackers, portions);

  return team.map(({ pokemon }: ShieldAttacker) => pokemon);
}

/** The better one of attack and special attack. The game leaves tastes out here and gives every shiny the same bonus. */
export function calculateShieldStrength({ species, level, rank, shiny }: OwnedPokemon): number {
  const { attack, specialAttack }: BattleStats = calculateBattleStats({
    species,
    level,
    rank,
    shinyBonus: shiny ? WORLD_BOSS.shield.shinyBonus : 0,
    taste: NO_TASTE,
  });

  return Math.max(attack, specialAttack);
}
