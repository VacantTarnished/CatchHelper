import { FIGHT_RULES, RULES, SPECIES } from "../game/data/gameData";
import type { Move } from "../game/data/model/interfaces/move";
import type { Species } from "../game/data/model/interfaces/species";
import type { MovesInUse } from "../game/moves/model/interfaces/movesInUse";
import { getMovesInUse, NOTHING_SWITCHED_OFF } from "../game/moves/movesInUse";
import { calculateBattleStats, NO_TASTE } from "../game/stats/battleStats";
import type { StatSources } from "../game/stats/model/interfaces/statSources";
import type { Fighter } from "./model/interfaces/fighter";
import type { FightKind } from "./model/interfaces/fightKind";
import type { Opponent } from "./model/interfaces/opponent";
import type { OwnPokemon } from "./model/interfaces/ownPokemon";

const NO_HIT_POINT_BOOST: number = 1;
const LOWEST_TEAM_STRENGTH: number = 1;
const USUAL_HIT_POINTS: number = 1;

/** One of the player's Pokémon. */
export function createTeamMember(pokemon: OwnPokemon, kind: FightKind): Fighter {
  const { level, rank, switchedOffMoves }: OwnPokemon = pokemon;
  const sources: StatSources = {
    species: pokemon.species,
    level: Math.min(level, kind.highestLevel),
    rank: calculateRankThatCounts(rank, kind.highestRank),
    shinyBonus: pokemon.shinyBonus,
    taste: pokemon.taste,
  };

  return createFighter(sources, level, switchedOffMoves, kind, calculateTeamStrength(pokemon));
}

function calculateRankThatCounts(rank: number, highestRank: number): number {
  const ranksAbove: number = Math.max(0, rank - highestRank);

  return rank - ranksAbove + ranksAbove * FIGHT_RULES.eliteShareOfHigherRanks;
}

/** A shiny counts like a Pokémon without a rank, however strong it is. */
function calculateTeamStrength({ shiny, level, rank }: OwnPokemon): number {
  if (shiny) {
    return LOWEST_TEAM_STRENGTH;
  }

  return Math.max(LOWEST_TEAM_STRENGTH, (level / RULES.maxLevel) * RULES.rankFactor ** rank);
}

/** One that helps in a shiny raid without being the player's. The game counts it as a weak one when it sets the boss's HP. */
export function createCompanion(pokemon: OwnPokemon, kind: FightKind): Fighter {
  return { ...createTeamMember(pokemon, kind), teamStrength: LOWEST_TEAM_STRENGTH };
}

/** One that the team fights against. A boss gets its HP only in the fight, because they can depend on the team. */
export function createOpponent({ id, level, rank = 0, statFactor = 1 }: Opponent, kind: FightKind): Fighter {
  const species: Species | undefined = SPECIES.get(id);

  if (species === undefined) {
    throw new Error(`The game's data has no Pokémon ${id} to fight against.`);
  }

  // The game multiplies the stats of an opponent in the same place as those of a shiny.
  const sources: StatSources = { species, level, rank, shinyBonus: statFactor - 1, taste: NO_TASTE };

  return {
    ...createFighter(sources, level, NOTHING_SWITCHED_OFF, kind, LOWEST_TEAM_STRENGTH),
    stats: calculateBattleStats(sources, getHitPointBoost(kind) * (kind.trainer?.hitPoints ?? USUAL_HIT_POINTS)),
  };
}

function createFighter(
  sources: StatSources,
  ownLevel: number,
  switchedOffMoves: ReadonlySet<string>,
  kind: FightKind,
  teamStrength: number,
): Fighter {
  const { attacks, statusMoves }: MovesInUse = getMovesInUse(sources.species, ownLevel, switchedOffMoves);

  return {
    sources,
    ownLevel,
    switchedOffMoves,
    stats: calculateBattleStats(sources, getHitPointBoost(kind)),
    attacks: attacks.filter(isUsable),
    statusMoves: statusMoves.toReversed(),
    teamStrength,
  };
}

export function getHitPointBoost({ hasHitPointBoost }: FightKind): number {
  return hasHitPointBoost ? RULES.hpBoost : NO_HIT_POINT_BOOST;
}

function isUsable({ strength }: Move): boolean {
  return strength > 0;
}

/** Ditto attacks with the types, stats and attacks of the one before it, but at its own level and rank. */
export function copySpecies(fighter: Fighter, species: Species): Fighter {
  const { sources, ownLevel, switchedOffMoves }: Fighter = fighter;
  const copiedSources: StatSources = { ...sources, species };

  return {
    ...fighter,
    sources: copiedSources,
    stats: calculateBattleStats(copiedSources),
    attacks: getMovesInUse(species, ownLevel, switchedOffMoves).attacks.filter(isUsable),
  };
}
