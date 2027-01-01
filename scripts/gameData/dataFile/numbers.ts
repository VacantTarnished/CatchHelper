import type { AnyNode } from "acorn";
import type { FightRules } from "../../../src/game/data/model/interfaces/fightRules.ts";
import type { Region as ShippedRegion } from "../../../src/game/data/model/interfaces/region.ts";
import type { Species } from "../../../src/game/data/model/interfaces/species.ts";
import type { MoveNumbers } from "../../../src/game/data/model/types/moveNumbers.ts";
import type { StatusMoveNumbers } from "../../../src/game/data/model/types/statusMoveNumbers.ts";
import type { AttackMove } from "../attacks/model/interfaces/attackMove.ts";
import type { LearnedAttack } from "../attacks/model/interfaces/learnedAttack.ts";
import type { LearnedStatusMove } from "../attacks/model/interfaces/learnedStatusMove.ts";
import type { StatusMove } from "../attacks/model/interfaces/statusMove.ts";
import type { MoveRules } from "../attacks/moveRules.ts";
import { readPowerRules } from "../attacks/powerRules.ts";
import { readBosses } from "../bosses/bosses.ts";
import type { ConditionRules } from "../conditions/conditionRules.ts";
import { readLevelingRules } from "../leveling/levelingRules.ts";
import { findFamilies } from "../pokedex/families.ts";
import type { Evolution } from "../pokedex/model/interfaces/evolution.ts";
import type { Family } from "../pokedex/model/interfaces/family.ts";
import type { PokedexEntry } from "../pokedex/model/interfaces/pokedexEntry.ts";
import { RULES } from "../rules/checkedRules.ts";
import { COPYING_POKEMON, FIGHT_RULES, THAWING_TYPE } from "../rules/fightRules.ts";
import { FIGHT_TIMES } from "../rules/fightTimes.ts";
import type { Region } from "../rules/model/interfaces/region.ts";
import type { Theme } from "../rules/model/interfaces/theme.ts";
import { readPairsKeptApart } from "../rules/pairsKeptApart.ts";
import { readIdsNotCountedAsShiny, readRegions } from "../rules/regions.ts";
import { toJsonText } from "./jsonText.ts";
import type { LearnedMoves } from "./model/interfaces/learnedMoves.ts";
import type { MoveAndConditionRules } from "./model/interfaces/moveAndConditionRules.ts";
import type { PokemonTypes } from "./model/interfaces/pokemonTypes.ts";
import type { PokemonWithAttacks } from "./model/interfaces/pokemonWithAttacks.ts";
import type { SharedNumbers } from "./model/interfaces/sharedNumbers.ts";
import { findOpponentsOfAllRegions, findOpponentsOfThemes } from "./opponents.ts";
import { getIndexOfType, readPokemonTypes } from "./pokemonTypes.ts";

/** Everything the extension calculates with: the rules, the Pokémon and their attacks, the themes and who is met there. */
export function createNumbersJson(
  game: AnyNode,
  pokedex: readonly PokedexEntry[],
  themes: readonly Theme[],
  evolutions: ReadonlyMap<number, Evolution>,
  { pokemon, attacks, statusMoves }: LearnedMoves,
  { moveRules, conditions }: MoveAndConditionRules,
): string {
  const { types, typeChart }: PokemonTypes = readPokemonTypes(game);
  const regions: Region[] = readRegions(game);
  const families: Map<number, Family> = findFamilies(pokedex, evolutions);

  const rest: SharedNumbers = {
    rules: { ...RULES, struggleStrength: moveRules.getStruggleStrength() },
    fightRules: createFightRules(moveRules, conditions, types),
    fightTimes: FIGHT_TIMES,
    regions: addShinyIds(regions, pokedex, readIdsNotCountedAsShiny(game)),
    types,
    typeChart,
    themes: findOpponentsOfThemes(themes, pokedex, evolutions, regions),
    keptApart: readPairsKeptApart(game),
    moves: [...attacks.values()].map((move: AttackMove) => toMoveNumbers(move, types)),
    statusMoves: [...statusMoves.values()].map((move: StatusMove) => toStatusMoveNumbers(move, types)),
    powerRules: readPowerRules(game),
    leveling: readLevelingRules(game),
    bosses: readBosses(game, types, findOpponentsOfAllRegions(pokedex, evolutions, regions)),
  };

  return toJsonText(
    rest,
    pokemon.map((entry: PokemonWithAttacks) =>
      toSpecies(entry, types, [...attacks.keys()], [...statusMoves.keys()], families.get(entry.pokemon.id)),
    ),
  );
}

function createFightRules(moveRules: MoveRules, { immuneTypes }: ConditionRules, types: readonly string[]): FightRules {
  return {
    ...FIGHT_RULES,
    hitOdds: moveRules.getHitOdds(),
    struggleAccuracy: moveRules.getStruggleAccuracy(),
    immuneTypes: Object.fromEntries(
      [...immuneTypes].map(([condition, names]: [string, readonly string[]]) => [
        condition,
        names.map((name: string) => getIndexOfType(types, name)),
      ]),
    ),
    copyingPokemon: COPYING_POKEMON,
    thawingType: getIndexOfType(types, THAWING_TYPE),
  };
}

/** Adds to every region the Pokémon that count for how many of its shinies a player has. */
function addShinyIds(
  regions: readonly Region[],
  pokedex: readonly PokedexEntry[],
  notCounted: ReadonlySet<number>,
): ShippedRegion[] {
  return regions.map((region: Region) => ({
    ...region,
    shinyIds: pokedex
      .filter(({ id, legendary }: PokedexEntry) => id >= region.firstId && id <= region.lastId && !legendary)
      .map(({ id }: PokedexEntry) => id)
      .filter((id: number) => !notCounted.has(id)),
  }));
}

function toMoveNumbers(move: AttackMove, types: readonly string[]): MoveNumbers {
  const { key, type, physical, strength, sameTypeStrength, power, accuracy }: AttackMove = move;

  return [
    key,
    getIndexOfType(types, type),
    Number(physical),
    strength,
    sameTypeStrength,
    power,
    accuracy,
    ...toRareNumbers(move),
  ];
}

/** What only some moves have, which the others leave out to keep the file small. */
function toRareNumbers({
  hits,
  hasDrawnHits,
  effect,
}: AttackMove): [] | [readonly number[], number] | [readonly number[], number, readonly string[], number] {
  if (effect !== undefined) {
    return [hits, Number(hasDrawnHits), effect.conditions, effect.chance];
  }

  return hits.length > 0 ? [hits, Number(hasDrawnHits)] : [];
}

function toStatusMoveNumbers(
  { key, type, conditions, chance }: StatusMove,
  types: readonly string[],
): StatusMoveNumbers {
  const [condition, ...others]: readonly string[] = conditions;

  if (condition === undefined || others.length > 0) {
    throw new Error(`The move "${key}" gives more than one condition, which no move without damage did before.`);
  }

  return [key, getIndexOfType(types, type), condition, chance];
}

function toSpecies(
  { pokemon, attacks, statusMoves }: PokemonWithAttacks,
  types: readonly string[],
  moveKeys: readonly string[],
  statusMoveKeys: readonly string[],
  family: Family | undefined,
): Species {
  return {
    id: pokemon.id,
    base: pokemon.baseId === pokemon.id ? undefined : pokemon.baseId,
    types: pokemon.types.map((type: string) => getIndexOfType(types, type)),
    stats: pokemon.stats,
    attacks: attacks.flatMap(({ level, move }: LearnedAttack) => [level, moveKeys.indexOf(move.key)]),
    statusMoves: toStatusMovePlaces(statusMoves, statusMoveKeys),
    group: getGroup(pokemon),
    legendary: pokemon.legendary || undefined,
    firstStage: family?.firstStage,
    evolves: family?.evolves || undefined,
  };
}

/** Nothing when there are none, which is so for most Pokémon and keeps the file small. */
function toStatusMovePlaces(
  statusMoves: readonly LearnedStatusMove[],
  statusMoveKeys: readonly string[],
): number[] | undefined {
  return statusMoves.length > 0
    ? statusMoves.flatMap(({ level, move }: LearnedStatusMove) => [level, statusMoveKeys.indexOf(move.key)])
    : undefined;
}

/** Of each group a team holds only one: one mega, one form of the same legendary. */
function getGroup({ mega, single, baseId }: PokedexEntry): string | undefined {
  if (mega) {
    return "mega";
  }

  return single ? `one-${baseId}` : undefined;
}
