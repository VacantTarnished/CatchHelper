import { sortByRating } from "../../lists/ratedOrder";
import type { ChangeEffort } from "../model/interfaces/changeEffort";
import type { ChallengeTask } from "../model/interfaces/challengeTask";
import type { TrialRound } from "../model/interfaces/trialRound";
import { fillTeam, mayJoin } from "../teamFilling";
import { ChangeResults } from "./changeResults";
import type { TriedTeam } from "./model/interfaces/triedTeam";
import type { Raider } from "./model/interfaces/raider";
import type { TeamChange } from "./model/interfaces/teamChange";
import type { RaidTeam } from "./model/types/raidTeam";
import { calculateMeanWorth, type Trials } from "./trials";

/** Looks for the best team by changing one member after the other, as long as that makes it better. */
export class TeamSearch {
  /** The teams whose changes were all tried, with their members, first those without whom they do worst. */
  private readonly explored: Map<TriedTeam, RaidTeam> = new Map();

  constructor(
    /** Those who could be sent, the best at first sight first. */
    private readonly raiders: RaidTeam,
    private readonly task: Pick<ChallengeTask, "rules" | "fewest" | "most">,
    private readonly trials: Trials,
    private readonly effort: ChangeEffort,
    /** Those that the team is wanted for, who never leave it. All others have to fit to them. */
    private readonly kept: RaidTeam = [],
  ) {}

  async findBest(): Promise<RaidTeam> {
    const choices: RaidTeam = await this.chooseHelpful(this.raiders, this.task.most);
    const good: TriedTeam = await this.improve(
      this.trials.getTriedTeam(this.gather(this.raiders, this.task.most)),
      choices,
    );

    if (this.trials.isGoodEnough(good)) {
      return good.team;
    }

    const neededFirst: RaidTeam = this.explored.get(good) ?? good.team;

    // Who helps depends on the others, so beside a good team everyone gets a second chance.
    const newChoices: RaidTeam = await this.chooseHelpful([...neededFirst, ...choices], good.team.length);
    this.explored.clear();
    const best: TriedTeam = await this.improve(good, newChoices);

    return best.team;
  }

  /**
   * Goes on from a team that is good already, with everyone who does well beside its members.
   * Gives the teams that did best then, the very best first.
   */
  async improveFrom(team: RaidTeam): Promise<RaidTeam[]> {
    const choices: RaidTeam = await this.chooseHelpful([...team, ...this.raiders], team.length);
    await this.improve(this.trials.getTriedTeam(team), choices);
    const best: TriedTeam[] = await this.trials.findBest(this.effort.lastRounds);

    return best.map((triedTeam: TriedTeam) => triedTeam.team);
  }

  /** Only a fight shows who helps the others, such as by putting the boss to sleep. Each fights beside the first of `others` that fit. */
  private async chooseHelpful(others: RaidTeam, size: number): Promise<RaidTeam> {
    // Whoever is judged beside those who are kept needs a place of their own. A team without one of these could win the search otherwise.
    const places: number = Math.max(size, this.kept.length + 1);

    // Then nobody else has a place anyway.
    if (places > this.task.most) {
      return [];
    }

    const teams: [Raider, TriedTeam][] = this.raiders.map((raider: Raider) => [
      raider,
      this.trials.getTriedTeam(this.gather([raider, ...this.kept, ...others], places)),
    ]);
    await this.trials.letTry(
      teams.map(([, triedTeam]: [Raider, TriedTeam]) => triedTeam),
      this.effort.triesOfNewcomer,
    );

    return sortByRating(
      teams.map(([raider, triedTeam]: [Raider, TriedTeam]) => [raider, calculateMeanWorth(triedTeam)] as const),
    ).slice(0, this.effort.mostChoices);
  }

  private gather(wanted: RaidTeam, most: number): RaidTeam {
    return fillTeam(wanted, most, this.task.rules);
  }

  private async improve(start: TriedTeam, choices: RaidTeam): Promise<TriedTeam> {
    const { mostSteps, rounds, lastRounds }: ChangeEffort = this.effort;
    let best: TriedTeam = start;

    for (let step: number = 0; step < mostSteps; step++) {
      if (this.isDone(best)) {
        best = await this.compareBest(lastRounds, best);
      }

      if (this.isDone(best)) {
        return best;
      }

      await this.tryChanges(best, choices);
      best = await this.compareBest(rounds, best);
    }

    return this.compareBest(lastRounds, best);
  }

  /** `known` as long as no team has been tried. */
  private async compareBest(rounds: readonly TrialRound[], known: TriedTeam): Promise<TriedTeam> {
    const [best = known]: TriedTeam[] = await this.trials.findBest(rounds);

    return best;
  }

  private isDone(triedTeam: TriedTeam): boolean {
    return this.explored.has(triedTeam) || this.trials.isGoodEnough(triedTeam);
  }

  private async tryChanges(triedTeam: TriedTeam, choices: RaidTeam): Promise<void> {
    const changes: TeamChange[] = this.listChanges(triedTeam.team, choices);
    await this.trials.letTry(
      changes.map((change: TeamChange) => change.triedTeam),
      this.effort.triesOfChange,
    );

    const results: ChangeResults = new ChangeResults(changes);
    results.noteExpectedWorths();
    this.explored.set(triedTeam, results.sortByNeed(triedTeam.team));
  }

  /** All teams that differ in one member: another one, one less or one more. */
  private listChanges(team: RaidTeam, choices: RaidTeam): TeamChange[] {
    const { fewest, most }: Pick<ChallengeTask, "fewest" | "most"> = this.task;
    const changes: TeamChange[] = [];

    for (const leaving of team.filter((member: Raider) => !this.kept.includes(member))) {
      const others: RaidTeam = team.filter((member: Raider) => member !== leaving);

      if (others.length >= fewest) {
        changes.push({ leaving, triedTeam: this.trials.getTriedTeam(others) });
      }

      changes.push(...this.listWithOneMore(others, choices, leaving));
    }

    if (team.length < most) {
      changes.push(...this.listWithOneMore(team, choices));
    }

    return changes;
  }

  private listWithOneMore(others: RaidTeam, choices: RaidTeam, leaving?: Raider): TeamChange[] {
    return choices
      .filter((raider: Raider) => raider !== leaving && mayJoin(raider, others, this.task.rules))
      .map((joining: Raider) => ({
        leaving,
        joining,
        triedTeam: this.trials.getTriedTeam([...others, joining]),
      }));
  }
}
