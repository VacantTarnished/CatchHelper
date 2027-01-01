import { canGiveCondition, rateAtFirstSight } from "../../fights/duel";
import { createTeamMember } from "../../fights/fighters";
import type { Fighter } from "../../fights/model/interfaces/fighter";
import type { FightKind } from "../../fights/model/interfaces/fightKind";
import type { OwnedPokemon } from "../../game/save/model/interfaces/ownedPokemon";
import type { Portions } from "../../pacing/portions";
import { describeSwitches } from "../../switches/switchedMoves";
import type { ChallengeTask } from "../model/interfaces/challengeTask";
import type { FirstChoice } from "../model/interfaces/firstChoice";
import { getCopyKey, getGroupKey } from "../teamRules";
import { sortByUid } from "../uidOrder";
import type { RatedRaider } from "./model/interfaces/ratedRaider";
import type { Raider } from "./model/interfaces/raider";
import type { RaidTeam } from "./model/types/raidTeam";

/** Copies of the same Pokémon differ in rank and attacks, and the first look can't tell for sure which one does best. */
const MOST_COPIES: number = 3;

/** For the search of the best team against a boss, and for those who would help it. */
export const USUAL_FIRST_CHOICE: FirstChoice = { mostAttackers: 40, mostSupporters: 60 };

/**
 * Those who do best against the opponents at first sight, the best first. The look sees neither the conditions they give nor what
 * the whole team does. So those who can give a condition are only compared with each other, and it only drops who surely isn't needed.
 */
export async function chooseRaiders(
  { pokemon, opponents, kind }: Pick<ChallengeTask, "pokemon" | "opponents" | "kind">,
  { mostAttackers, mostSupporters }: FirstChoice,
  portions: Portions,
): Promise<Raider[]> {
  // The order of the save says nothing, and two equally good ones have to come in the same order every time.
  const sorted: Pick<Raider, "pokemon">[] = sortByUid(pokemon.map((entry: OwnedPokemon) => ({ pokemon: entry })));
  const rated: RatedRaider[] = await portions.map(sorted, ({ pokemon: entry }: Pick<Raider, "pokemon">) =>
    lookAt(entry, opponents, kind),
  );
  const bestFirst: RatedRaider[] = limitCopies(
    rated.sort((one: RatedRaider, other: RatedRaider) => other.rating - one.rating),
  );
  const chosen: Set<RatedRaider> = new Set([
    ...bestFirst.filter(({ supporter }: RatedRaider) => !supporter).slice(0, mostAttackers),
    ...bestFirst.filter(({ supporter }: RatedRaider) => supporter).slice(0, mostSupporters),
  ]);

  return bestFirst.filter((entry: RatedRaider) => chosen.has(entry)).map(({ raider }: RatedRaider) => raider);
}

function lookAt(pokemon: OwnedPokemon, opponents: readonly Fighter[], kind: FightKind): RatedRaider {
  const raider: Raider = toRaider(pokemon, kind);
  const { fighter }: Raider = raider;

  return {
    raider,
    rating: opponents.reduce((sum: number, opponent: Fighter) => sum + rateAtFirstSight(fighter, opponent, kind), 0),
    supporter: opponents.some((opponent: Fighter) => canGiveCondition(fighter, opponent, kind)),
  };
}

/** In the order of the raiders. Whoever isn't one of them, because they don't look good at first sight, comes last. */
export function sortByFirstSight(team: RaidTeam, raiders: RaidTeam): Raider[] {
  const others: RaidTeam = team.filter((member: Raider) => !raiders.includes(member));

  return [...raiders.filter((raider: Raider) => team.includes(raider)), ...others];
}

export function toPokemon(team: readonly Raider[]): OwnedPokemon[] {
  return team.map(({ pokemon }: Raider) => pokemon);
}

export function toRaider(pokemon: OwnedPokemon, kind: FightKind): Raider {
  return {
    key: describeSwitches(pokemon),
    pokemon,
    group: getGroupKey(pokemon),
    fighter: createTeamMember(pokemon, kind),
  };
}

function limitCopies(raiders: readonly RatedRaider[]): RatedRaider[] {
  const counts: Map<string, number> = new Map();

  return raiders.filter(({ raider }: RatedRaider) => {
    const copy: string = getCopyKey(raider.pokemon);
    const count: number = counts.get(copy) ?? 0;
    counts.set(copy, count + 1);

    return count < MOST_COPIES;
  });
}
