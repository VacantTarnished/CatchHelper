import type { FightOutcome } from "../../bossFights/model/interfaces/fightOutcome";
import type { FightRunner } from "../../bossFights/model/interfaces/fightRunner";
import { estimateFromFights } from "../../estimates/attempts";
import type { WinEstimate } from "../../estimates/model/interfaces/winEstimate";
import { roundToShownSeconds } from "../../fights/waitingTimes";
import { getEntryAt } from "../../lists/entryAt";
import { calculateLowestChance } from "../lowestChance";
import type { ChangeEffort } from "../model/interfaces/changeEffort";
import { SEED_OF_MEASURING } from "../seeds";
import { BossTries } from "./bossTries";
import type { FoughtTeam } from "./model/interfaces/foughtTeam";
import type { MeasuredTeam } from "./model/interfaces/measuredTeam";
import type { RaidTeam } from "./model/types/raidTeam";
import type { SizedBossTask } from "./model/types/sizedBossTask";
import { toPokemon } from "./raiders";
import { TeamSearch } from "./teamSearch";
import { Trials } from "./trials";

/** The player sees no time for a team that wins less often, so there is nothing to gain. */
const LOWEST_CHANCE_WITH_TIME: number = 0.01;

/** Chosen in trials. */
const EFFORT: ChangeEffort = {
  triesOfNewcomer: 4,
  mostChoices: 30,
  triesOfChange: 4,
  mostSteps: 6,
  rounds: [
    { teams: 30, tries: 20 },
    { teams: 10, tries: 80 },
  ],
  lastRounds: [{ teams: 8, tries: 300 }],
};
const MOST_MEASURED_TEAMS: number = 6;
/** Enough to see which teams are fast, so that only few need all the fights. */
const FIRST_LOOK_FIGHTS: number = 1000;
/** A team that loses too often is out after each so many. More at once would be fought in vain, and fewer ask too often for what others do. */
const FIGHTS_AT_ONCE: number = 500;
/** How much too low a chance can look in so few fights, from 0 to 1. */
const FIRST_LOOK_ERROR: number = 0.03;
const MEASURING_FIGHTS: number = 6000;
/** So many standard deviations stay between a team and the lowest chance, because its measured chance has luck in it. */
const SAFE_DEVIATIONS: number = 1.5;

/** Goes on from the team that wins most often, to the one that needs the least time among those that win about as often. */
export class FasterTeam {
  private readonly search: TeamSearch;

  constructor(
    raiders: RaidTeam,
    private readonly task: SizedBossTask,
    /** How many times as fast the game shows the fight. */
    private readonly pace: number,
    private readonly fights: FightRunner,
  ) {
    this.search = new TeamSearch(raiders, task, new Trials(BossTries.forSpeed(task, pace, fights)), EFFORT);
  }

  async find(surest: RaidTeam): Promise<RaidTeam> {
    const [surestMeasured]: MeasuredTeam[] = await this.measure([surest], MEASURING_FIGHTS, LOWEST_CHANCE_WITH_TIME);

    if (surestMeasured === undefined) {
      return surest;
    }

    const measured: MeasuredTeam[] = [surestMeasured];
    const lowestChance: number = calculateLowestChance(surestMeasured.chance);

    for (const team of await this.choosePromising(await this.search.improveFrom(surest), surestMeasured)) {
      const [measuredTeam]: MeasuredTeam[] = await this.measure([team], MEASURING_FIGHTS, lowestChance);

      if (measuredTeam !== undefined) {
        measured.push(measuredTeam);

        // The teams that come now are slower. One that looks as fast could win a bit more often, but measuring those too takes half as long again
        // as the whole search in our trials.
        if (chooseFastest(measured, surestMeasured) === measuredTeam) {
          break;
        }
      }
    }

    return chooseFastest(measured, surestMeasured).team;
  }

  /** Those that look faster than the surest one, the fastest first. */
  private async choosePromising(teams: readonly RaidTeam[], surest: MeasuredTeam): Promise<RaidTeam[]> {
    const lowestChance: number = calculateLowestChance(surest.chance) - FIRST_LOOK_ERROR;
    const measured: MeasuredTeam[] = await this.measure(
      teams.slice(0, MOST_MEASURED_TEAMS),
      FIRST_LOOK_FIGHTS,
      lowestChance,
    );

    return measured
      .filter(({ seconds }: MeasuredTeam) => seconds < surest.seconds)
      .toSorted((one: MeasuredTeam, other: MeasuredTeam) => one.seconds - other.seconds)
      .map(({ team }: MeasuredTeam) => team);
  }

  /** Without those that win less often than that. Each of them stops soon after that is sure. */
  private async measure(teams: readonly RaidTeam[], count: number, lowestChance: number): Promise<MeasuredTeam[]> {
    const mostLosses: number = Math.min(count * (1 - lowestChance), count - 1);
    let left: FoughtTeam[] = teams.map((team: RaidTeam) => ({ team, outcomes: [] }));

    for (let from: number = 0; from < count && left.length > 0; from += FIGHTS_AT_ONCE) {
      await this.letFight(left, from, Math.min(count, from + FIGHTS_AT_ONCE));
      left = left.filter(({ outcomes }: FoughtTeam) => countLosses(outcomes) <= mostLosses);
    }

    return left.map((foughtTeam: FoughtTeam) => this.summarize(foughtTeam));
  }

  private async letFight(teams: readonly FoughtTeam[], from: number, to: number): Promise<void> {
    const outcomes: FightOutcome[][] = await this.fights.run(
      teams.map(({ team }: FoughtTeam) => ({
        setup: this.task,
        team: toPokemon(team),
        seed: SEED_OF_MEASURING,
        from,
        to,
      })),
    );

    for (const [place, { outcomes: all }] of teams.entries()) {
      all.push(...getEntryAt(outcomes, place));
    }
  }

  private summarize({ team, outcomes }: FoughtTeam): MeasuredTeam {
    // Whoever never wins is never done.
    const { chance, seconds = Infinity }: WinEstimate = estimateFromFights(outcomes, this.pace);

    return { team, chance, seconds };
  }
}

function countLosses(outcomes: readonly FightOutcome[]): number {
  return outcomes.filter(({ won }: FightOutcome) => !won).length;
}

/**
 * The fastest of the teams that win about as often as the best of them. The surest team of the search counts as it is. Another one has to be so
 * good that luck in measuring can hardly be the reason.
 * The player gives up wins only for a time that looks shorter, so without that the best one stays.
 */
export function chooseFastest(teams: readonly MeasuredTeam[], surest: MeasuredTeam): MeasuredTeam {
  let best: MeasuredTeam = surest;

  for (const team of teams) {
    if (team.chance > best.chance) {
      best = team;
    }
  }

  const lowestChance: number = calculateLowestChance(best.chance);
  const deviation: number = Math.sqrt((2 * best.chance * (1 - best.chance)) / MEASURING_FIGHTS);
  let fastest: MeasuredTeam = best;

  for (const team of teams) {
    const lowestOfTeam: number = team === surest ? lowestChance : lowestChance + SAFE_DEVIATIONS * deviation;

    if (team.chance >= lowestOfTeam && isPreferred(team, fastest)) {
      fastest = team;
    }
  }

  return fastest;
}

/** Of two that take equally long for the player, the one that wins more often. */
function isPreferred(one: MeasuredTeam, other: MeasuredTeam): boolean {
  const seconds: number = roundToShownSeconds(one.seconds);
  const otherSeconds: number = roundToShownSeconds(other.seconds);

  return seconds === otherSeconds ? one.chance > other.chance : seconds < otherSeconds;
}
