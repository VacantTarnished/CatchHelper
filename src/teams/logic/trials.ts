import { getEntryAt } from "../../lists/entryAt";
import type { TeamTries } from "../model/interfaces/teamTries";
import type { TrialRound } from "../model/interfaces/trialRound";
import type { TryOrder } from "../model/interfaces/tryOrder";
import type { TriedTeam } from "./model/interfaces/triedTeam";
import type { Raider } from "./model/interfaces/raider";
import type { RaidTeam } from "./model/types/raidTeam";

/** The expected worth of a team counts as much as so many tries of its own. */
const TRIES_OF_EXPECTATION: number = 10;

/** The teams of one search, and how each did in its tries. A team that is asked for again tries only what is missing. */
export class Trials {
  private readonly teams: Map<string, TriedTeam> = new Map();

  constructor(private readonly tries: TeamTries) {}

  /** Whether a team has done so well up to now that no other could do noticeably better. */
  isGoodEnough(triedTeam: TriedTeam): boolean {
    return calculateMeanWorth(triedTeam) >= this.tries.enough;
  }

  /** The same for the same team, whatever the order of its members. */
  getTriedTeam(team: RaidTeam): TriedTeam {
    const key: string = team
      .map((raider: Raider) => raider.key)
      .sort()
      .join(", ");
    const known: TriedTeam = this.teams.get(key) ?? { team, tries: 0, worth: 0 };
    this.teams.set(key, known);

    return known;
  }

  /** Makes sure that each of them has had at least so many tries. */
  letTry(teams: readonly TriedTeam[], tries: number): Promise<void> {
    return letTeamsTry(this.tries, teams, tries);
  }

  /**
   * The best of all teams so far that come into question, the very best first.
   * In each round the best ones get more tries, and only they go on to the next.
   */
  async findBest(
    rounds: readonly TrialRound[],
    comesIntoQuestion: (team: RaidTeam) => boolean = () => true,
  ): Promise<TriedTeam[]> {
    let left: TriedTeam[] = sortByWorth(
      [...this.teams.values()].filter(({ team, tries }: TriedTeam) => tries > 0 && comesIntoQuestion(team)),
    );

    for (const { teams: most, tries } of rounds) {
      left = left.slice(0, most);
      await this.letTry(left, tries);
      left = sortByWorth(left);
    }

    return left;
  }
}

/** The same for teams of several searches. */
export async function letTeamsTry(tries: TeamTries, teams: readonly TriedTeam[], count: number): Promise<void> {
  // The same team can be meant more than once.
  const unfinished: TriedTeam[] = [...new Set(teams)].filter((triedTeam: TriedTeam) => triedTeam.tries < count);
  const worths: readonly (readonly number[])[] = await tries.letTry(
    unfinished.map(({ team, tries: from }: TriedTeam): TryOrder => ({ team, from, to: count })),
  );

  for (const [place, triedTeam] of unfinished.entries()) {
    for (const worth of getEntryAt(worths, place)) {
      triedTeam.worth += worth;
      triedTeam.tries++;
    }
  }
}

/** The best first, by what is known of each until now. */
export function sortByWorth(teams: readonly TriedTeam[]): TriedTeam[] {
  return teams.toSorted((one: TriedTeam, other: TriedTeam) => estimateWorth(other) - estimateWorth(one));
}

/** How good a team is on average, by its own tries alone. Higher is better. */
export function calculateMeanWorth({ worth, tries }: TriedTeam): number {
  return worth / tries;
}

function estimateWorth(triedTeam: TriedTeam): number {
  const { worth, tries, expectedWorth }: TriedTeam = triedTeam;

  if (expectedWorth === undefined) {
    return calculateMeanWorth(triedTeam);
  }

  return (worth + TRIES_OF_EXPECTATION * expectedWorth) / (tries + TRIES_OF_EXPECTATION);
}
