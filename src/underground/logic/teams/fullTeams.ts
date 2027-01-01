import { RULES } from "../../../game/data/gameData";
import { getEntryAt } from "../../../lists/entryAt";
import type { Portions } from "../../../pacing/portions";
import { canBeTogether } from "../../../teams/teamRules";
import { generateCombinations } from "../lists/combinations";
import type { ChosenTeam } from "./model/interfaces/chosenTeam";
import type { Finalist } from "./model/interfaces/finalist";
import type { GrowingKind } from "./model/interfaces/growingKind";
import type { Kind } from "./model/interfaces/kind";
import type { NextTeamSearch } from "./model/interfaces/nextTeamSearch";
import { getKindInTeams } from "./team";

/**
 * As many full teams as the game's rules allow, but no more than the limit. It looks at nothing but the rules, so the
 * teams are only a start for the search for good ones.
 */
export async function findMostFullTeams(
  finalists: readonly Finalist[],
  limit: number,
  portions: Portions,
): Promise<Finalist[][]> {
  const kinds: Kind[] = groupByKind(finalists);
  const failed: Set<string> = new Set();

  for (let count: number = limit; count > 0; count--) {
    const teams: Finalist[][] | undefined = await findFullTeams(kinds, count, failed, portions);

    if (teams !== undefined) {
      return teams;
    }
  }

  return [];
}

function groupByKind(finalists: readonly Finalist[]): Kind[] {
  const kinds: Map<string, GrowingKind> = new Map();

  for (const finalist of finalists) {
    const name: string = getKindInTeams(finalist);
    const kind: GrowingKind = kinds.get(name) ?? { name, group: finalist.group, members: [] };
    kind.members.push(finalist);
    kinds.set(name, kind);
  }

  return [...kinds.values()];
}

/**
 * Tries every way, but begins with the largest groups, so that the first one nearly always works. When there is no other way
 * for a team, it goes back to the one before and tries the next way for that. Many ways leave the same Pokémon for the other
 * teams, so what has failed is kept and not tried again.
 */
async function findFullTeams(
  kinds: readonly Kind[],
  count: number,
  failed: Set<string>,
  portions: Portions,
): Promise<Finalist[][] | undefined> {
  const chosen: ChosenTeam[] = [];
  // One for each chosen team, and one for the team that comes next.
  const searches: NextTeamSearch[] = [];

  while (chosen.length < count) {
    if (searches.length === chosen.length) {
      const kindsLeft: readonly Kind[] = chosen.at(-1)?.kindsLeft ?? kinds;
      searches.push(await startSearch(kindsLeft, count - chosen.length, failed, portions));
    }

    const search: NextTeamSearch = getEntryAt(searches, chosen.length);
    const way: ChosenTeam | undefined = search.ways.next().value;

    if (way !== undefined) {
      chosen.push(way);
    } else if (chosen.length > 0) {
      failed.add(search.task);
      searches.pop();
      chosen.pop();
    } else {
      return undefined;
    }
  }

  return chosen.map(({ team }: ChosenTeam) => [...team]);
}

/** The search has no way at all when it is known or easy to see that so many teams can't be made. */
async function startSearch(
  kinds: readonly Kind[],
  teamCount: number,
  failed: ReadonlySet<string>,
  portions: Portions,
): Promise<NextTeamSearch> {
  const task: string = `${teamCount} of ${kinds.map(({ name, members }: Kind) => `${members.length} ${name}`).join()}`;

  if (failed.has(task)) {
    return { task, ways: [].values() };
  }

  await portions.pauseWhenDue();
  const groupSizes: Map<string, number> = countGroupSizes(kinds);
  const enoughPlaces: boolean = countUsablePlaces(groupSizes, teamCount) >= teamCount * RULES.teamSize;

  return { task, ways: enoughPlaces ? generateTeams(kinds, groupSizes) : [].values() };
}

function countGroupSizes(kinds: readonly Kind[]): Map<string, number> {
  const sizes: Map<string, number> = new Map();

  for (const { group, members } of kinds) {
    sizes.set(group, (sizes.get(group) ?? 0) + members.length);
  }

  return sizes;
}

/** A group can give one member to each team, and no more than it has. */
function countUsablePlaces(groupSizes: ReadonlyMap<string, number>, teamCount: number): number {
  return [...groupSizes.values()].reduce((total: number, size: number) => total + Math.min(size, teamCount), 0);
}

function* generateTeams(
  kinds: readonly Kind[],
  groupSizes: ReadonlyMap<string, number>,
): Generator<ChosenTeam, undefined> {
  const getGroupSize: (kind: Kind) => number = ({ group }: Kind) => groupSizes.get(group) ?? 0;
  const largestFirst: Kind[] = [...kinds].sort((one: Kind, other: Kind) => getGroupSize(other) - getGroupSize(one));

  for (const chosen of generateCombinations(largestFirst, RULES.teamSize)) {
    const team: Finalist[] = chosen.flatMap(({ members }: Kind) => members.slice(0, 1));

    if (isAllowed(team)) {
      yield { team, kindsLeft: removeFirstOf(chosen, kinds) };
    }
  }

  return undefined;
}

function isAllowed(team: readonly Finalist[]): boolean {
  return team.every((member: Finalist, index: number) =>
    team.slice(index + 1).every((other: Finalist) => canBeTogether(member, other)),
  );
}

function removeFirstOf(chosen: readonly Kind[], kinds: readonly Kind[]): Kind[] {
  return kinds
    .map((kind: Kind) => (chosen.includes(kind) ? { ...kind, members: kind.members.slice(1) } : kind))
    .filter(({ members }: Kind) => members.length > 0);
}
