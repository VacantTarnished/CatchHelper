import { createTeamMember } from "../../../fights/fighters";
import { UNDERGROUND_FIGHT } from "../../../fights/fightKinds";
import { MOST_SLOTS, RULES } from "../../../game/data/gameData";
import type { OwnedPokemon } from "../../../game/save/model/interfaces/ownedPokemon";
import { calculateBattleStats } from "../../../game/stats/battleStats";
import { calculateLevelFactor } from "../../../game/stats/levelFactor";
import type { BattleStats } from "../../../game/stats/model/interfaces/battleStats";
import type { Portions } from "../../../pacing/portions";
import { getCopyKey, getGroupKey } from "../../../teams/teamRules";
import type { ThemeOpponents } from "../quickLook/themeOpponents";
import type { Candidate } from "./model/interfaces/candidate";
import type { EntryWithWins } from "./model/interfaces/entryWithWins";
import type { EstimatedPokemon } from "./model/interfaces/estimatedPokemon";
import { getKindInTeams, sortBestAloneFirst } from "./team";

const MOST_CANDIDATES: number = 250;
/** Enough for the best to be among them, and few enough that a player with hundreds of megas has others left. */
const MOST_CANDIDATES_PER_KIND: number = 20;
/** More than one also for a single slot, because the first look can't tell which of them does best there. */
const MOST_CANDIDATE_COPIES: number = MOST_SLOTS;
/**
 * However many slots are free now: a team that needs a mega often does better with the second or third best one, because of who else is in it.
 */
const BEST_PER_KIND: number = MOST_SLOTS;
/**
 * Four slots need 12 Pokémon. Of these at most 12 are of the only group with several kinds (Kyurem with three), because of
 * the limit above. At least 12 others are left, and those can always be spread over the teams.
 */
const BEST_PER_SLOT: number = 24;

/** Looks only at stats and level, so that the exact work is done for few, however many Pokémon a player has. */
export async function chooseCandidates(pokemon: readonly OwnedPokemon[], portions: Portions): Promise<Candidate[]> {
  const estimated: EstimatedPokemon[] = await portions.map(pokemon, (entry: OwnedPokemon) => ({
    pokemon: entry,
    group: getGroupKey(entry),
    estimate: estimateRoughly(entry),
  }));
  const strongestFirst: EstimatedPokemon[] = estimated.sort(
    (one: EstimatedPokemon, other: EstimatedPokemon) => other.estimate - one.estimate,
  );
  const chosen: EstimatedPokemon[] = limitKindsAndCopies(
    strongestFirst,
    MOST_CANDIDATES,
    MOST_CANDIDATES_PER_KIND,
    MOST_CANDIDATE_COPIES,
    getMoveSetKey,
  );

  return portions.map(chosen, ({ pokemon }: EstimatedPokemon) => toCandidate(pokemon));
}

export function toCandidate(pokemon: OwnedPokemon): Candidate {
  return { pokemon, group: getGroupKey(pokemon), fighter: createTeamMember(pokemon, UNDERGROUND_FIGHT) };
}

/** What a Pokémon can take times what it can deal, without types and attacks. */
function estimateRoughly(pokemon: OwnedPokemon): number {
  const { hitPoints, attack, defense, specialAttack, specialDefense }: BattleStats = calculateBattleStats(pokemon);
  const { level }: OwnedPokemon = pokemon;

  return (
    hitPoints *
    Math.max(attack, specialAttack) *
    Math.sqrt(defense * specialDefense) *
    calculateLevelFactor(level) *
    // The gap between two levels counts for what a Pokémon deals and again for what it takes.
    RULES.levelGap ** (2 * level)
  );
}

/**
 * The first look knows no attacks, so it would drop a copy whose attacks are better for others that only have higher stats.
 * Copies with other attacks switched off therefore count as other Pokémon there.
 */
function getMoveSetKey(pokemon: OwnedPokemon): string {
  return [getCopyKey(pokemon), ...[...pokemon.switchedOffMoves].sort()].join(" ");
}

/** The first ones, but no more of one kind and no more copies of one Pokémon than allowed. */
function limitKindsAndCopies<Entry extends Pick<Candidate, "pokemon" | "group">>(
  entries: readonly Entry[],
  most: number,
  mostPerKind: number,
  mostCopies: number,
  getKeyOfCopies: (pokemon: OwnedPokemon) => string,
): Entry[] {
  const kindCounts: Map<string, number> = new Map();
  const copyCounts: Map<string, number> = new Map();
  const chosen: Entry[] = [];

  for (const entry of entries) {
    const kind: string = getKindInTeams(entry);
    const copy: string = getKeyOfCopies(entry.pokemon);
    const kindCount: number = kindCounts.get(kind) ?? 0;
    const copyCount: number = copyCounts.get(copy) ?? 0;

    if (kindCount < mostPerKind && copyCount < mostCopies) {
      kindCounts.set(kind, kindCount + 1);
      copyCounts.set(copy, copyCount + 1);
      chosen.push(entry);
    }

    if (chosen.length === most) {
      break;
    }
  }

  return chosen;
}

/** Those who do best alone in one slot. No team holds two copies, so more of them than free slots would only take places. */
export async function chooseBestOfSlot(
  candidates: readonly Candidate[],
  opponents: ThemeOpponents,
  slotCount: number,
  portions: Portions,
): Promise<Candidate[]> {
  const bestFirst: Candidate[] = await sortBestFirst(candidates, opponents, portions);

  return limitKindsAndCopies(bestFirst, BEST_PER_SLOT, BEST_PER_KIND, slotCount, getCopyKey);
}

/** Only the wins take long to work out, so only that is done in portions. */
export async function sortBestFirst(
  candidates: readonly Candidate[],
  opponents: ThemeOpponents,
  portions: Portions,
): Promise<Candidate[]> {
  const withWins: EntryWithWins<Candidate>[] = await portions.map(candidates, (candidate: Candidate) => ({
    entry: candidate,
    wins: opponents.calculateWins(candidate.fighter),
  }));

  return sortBestAloneFirst(withWins, opponents.weights);
}
