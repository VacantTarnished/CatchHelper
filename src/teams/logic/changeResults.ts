import type { Raider } from "./model/interfaces/raider";
import type { TeamChange } from "./model/interfaces/teamChange";
import type { RaidTeam } from "./model/types/raidTeam";
import { calculateMeanWorth } from "./trials";

/**
 * What all changes of one team show together. Each of them has few tries, but everyone who leaves or joins does so in many of
 * them, and these averages tell much more than the tries of a single team.
 */
export class ChangeResults {
  private readonly mean: number;
  private readonly meansByLeaving: ReadonlyMap<Raider | undefined, number>;
  private readonly meansByJoining: ReadonlyMap<Raider | undefined, number>;

  /** Every change has been tried. */
  constructor(private readonly changes: readonly TeamChange[]) {
    this.mean = calculateMean(changes);
    this.meansByLeaving = calculateMeans(changes, ({ leaving }: TeamChange) => leaving);
    this.meansByJoining = calculateMeans(changes, ({ joining }: TeamChange) => joining);
  }

  /** A team that already has an expected worth keeps it. */
  noteExpectedWorths(): void {
    for (const { leaving, joining, triedTeam } of this.changes) {
      triedTeam.expectedWorth ??=
        this.getMean(this.meansByLeaving, leaving) + this.getMean(this.meansByJoining, joining) - this.mean;
    }
  }

  private getMean(means: ReadonlyMap<Raider | undefined, number>, raider: Raider | undefined): number {
    return means.get(raider) ?? this.mean;
  }

  /** The members of the team, first those without whom it does worst. */
  sortByNeed(team: RaidTeam): RaidTeam {
    return team.toSorted(
      (one: Raider, other: Raider) => this.getMean(this.meansByLeaving, one) - this.getMean(this.meansByLeaving, other),
    );
  }
}

function calculateMeans(
  changes: readonly TeamChange[],
  getRaider: (change: TeamChange) => Raider | undefined,
): Map<Raider | undefined, number> {
  const groups: Map<Raider | undefined, TeamChange[]> = new Map();

  for (const change of changes) {
    const raider: Raider | undefined = getRaider(change);
    const group: TeamChange[] = groups.get(raider) ?? [];
    group.push(change);
    groups.set(raider, group);
  }

  return new Map(
    [...groups].map(([raider, group]: [Raider | undefined, TeamChange[]]) => [raider, calculateMean(group)]),
  );
}

function calculateMean(changes: readonly TeamChange[]): number {
  return (
    changes.reduce((sum: number, { triedTeam }: TeamChange) => sum + calculateMeanWorth(triedTeam), 0) / changes.length
  );
}
