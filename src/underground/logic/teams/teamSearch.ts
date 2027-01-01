import { getEntryAt } from "../../../lists/entryAt";
import type { Portions } from "../../../pacing/portions";
import type { Change } from "./model/interfaces/change";
import type { Finalist } from "./model/interfaces/finalist";
import type { Joining } from "./model/interfaces/joining";
import { Team } from "./team";

/** Less than this is no gain but a rounding error, and could make the search go round in circles. */
const LEAST_GAIN: number = 1e-9;

/**
 * Puts together a good team for each of these slots, by filling them in this order and then changing members for as long
 * as that helps. Trying every combination would take far too long, so the result depends on the order.
 * There has to be a full team to start from for every slot.
 */
export async function buildTeams(
  slotIndices: readonly number[],
  weights: readonly Float64Array[],
  finalists: readonly Finalist[],
  start: readonly Finalist[][],
  portions: Portions,
): Promise<Team[]> {
  const createEmptyTeams: () => Team[] = () =>
    slotIndices.map((index: number) => new Team(index, getEntryAt(weights, index)));
  let teams: Team[] = createEmptyTeams();
  let free: Set<Finalist> = new Set(finalists);
  await fill(teams, free, portions);

  if (!teams.every((team: Team) => team.isFull())) {
    // The best ones went first, and those who are left are not allowed into the teams that still wait.
    teams = createEmptyTeams();
    free = new Set(finalists);
    deal(start, teams, free);
  }

  await improve(teams, free, portions);

  return teams;
}

/** Fills one team after the other, each place with the one who helps most. It ends early when nobody is allowed in. */
async function fill(teams: readonly Team[], free: Set<Finalist>, portions: Portions): Promise<void> {
  for (const team of teams) {
    while (!team.isFull()) {
      await portions.pauseWhenDue();
      const best: Joining | undefined = findBestNewcomer(team, free);

      if (best === undefined) {
        return;
      }

      team.add(best.newcomer);
      free.delete(best.newcomer);
    }
  }
}

/** The one who does most for the team, in the place of the member that leaves if there is one. */
function findBestNewcomer(team: Team, newcomers: Iterable<Finalist>, leaving?: Finalist): Joining | undefined {
  const others: Float64Array = team.addUpWinsWithout(leaving);
  let best: Joining | undefined;

  for (const newcomer of newcomers) {
    if (team.accepts(newcomer, leaving)) {
      const gain: number = team.logCost - team.calculateLogCostWith(others, newcomer);

      if (gain > (best?.gain ?? -Infinity)) {
        best = { gain, newcomer };
      }
    }
  }

  return best;
}

/** Gives the teams the members that they are known to fit. */
function deal(start: readonly Finalist[][], teams: readonly Team[], free: Set<Finalist>): void {
  teams.forEach((team: Team, index: number) => {
    for (const newcomer of start[index] ?? []) {
      team.add(newcomer);
      free.delete(newcomer);
    }
  });
}

/** Changes one member of a team at a time, also with the help of another team, for as long as that helps. */
async function improve(teams: readonly Team[], free: Set<Finalist>, portions: Portions): Promise<void> {
  let improved: boolean = true;

  while (improved) {
    improved = false;

    for (const team of teams) {
      for (const member of team.members) {
        await portions.pauseWhenDue();
        const change: Change | undefined = findBestChange(team, member, teams, free);

        if (change !== undefined && change.gain > LEAST_GAIN) {
          applyChange(change, team, member, free);
          improved = true;
        }
      }
    }
  }
}

function findBestChange(
  team: Team,
  leaving: Finalist,
  teams: readonly Team[],
  free: ReadonlySet<Finalist>,
): Change | undefined {
  const freeAfterward: Finalist[] = [...free, leaving];
  let best: Change | undefined = findBestNewcomer(team, free, leaving);

  for (const from of teams) {
    for (const newcomer of from === team ? [] : from.members) {
      const change: Change | undefined = findChangeWith(from, newcomer, team, leaving, freeAfterward);

      if (change !== undefined && change.gain > (best?.gain ?? -Infinity)) {
        best = change;
      }
    }
  }

  return best;
}

/** The newcomer leaves its team for this one, and its place there goes to a free one or to the one that leaves here. */
function findChangeWith(
  from: Team,
  newcomer: Finalist,
  team: Team,
  leaving: Finalist,
  freeAfterward: readonly Finalist[],
): Change | undefined {
  const joining: Joining | undefined = findBestNewcomer(team, [newcomer], leaving);

  // When only the other team would gain, the same change or a simpler one is found when it is that team's turn.
  if (joining === undefined || joining.gain <= 0) {
    return undefined;
  }

  const refill: Joining | undefined = findBestNewcomer(from, freeAfterward, newcomer);

  if (refill === undefined) {
    return undefined;
  }

  return { newcomer, gain: joining.gain + refill.gain, refill: { team: from, newcomer: refill.newcomer } };
}

function applyChange({ newcomer, refill }: Change, team: Team, leaving: Finalist, free: Set<Finalist>): void {
  team.replace(leaving, newcomer);
  refill?.team.replace(newcomer, refill.newcomer);

  // In this order, because the one that leaves can be the one who fills the other team up again.
  free.add(leaving);
  free.delete(refill?.newcomer ?? newcomer);
}
