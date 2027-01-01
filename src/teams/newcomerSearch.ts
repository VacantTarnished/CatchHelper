import type { OwnedPokemon } from "../game/save/model/interfaces/ownedPokemon";
import { getEntryAt } from "../lists/entryAt";
import { sortByRating } from "../lists/ratedOrder";
import type { Portions } from "../pacing/portions";
import type { ChangeEffort } from "./model/interfaces/changeEffort";
import type { NewcomerEffort } from "./model/interfaces/newcomerEffort";
import type { NewcomerGroup } from "./model/interfaces/newcomerGroup";
import type { NewcomerTeam } from "./model/interfaces/newcomerTeam";
import type { TeamTries } from "./model/interfaces/teamTries";
import { fillTeam, mayJoin } from "./teamFilling";
import type { Raider } from "./logic/model/interfaces/raider";
import type { SearchedTeam } from "./logic/model/interfaces/searchedTeam";
import type { TriedNewcomer } from "./logic/model/interfaces/triedNewcomer";
import type { TriedTeam } from "./logic/model/interfaces/triedTeam";
import type { RaidTeam } from "./logic/model/types/raidTeam";
import type { SizedBossTask } from "./logic/model/types/sizedBossTask";
import { toPokemon } from "./logic/raiders";
import { TeamSearch } from "./logic/teamSearch";
import { calculateMeanWorth, letTeamsTry, sortByWorth, Trials } from "./logic/trials";

/** How often each newcomer tries in the place of each member. */
const FIRST_TRIES: number = 10;
/** With how many teams each newcomer goes on. */
const TEAMS_PER_ROUND: number = 2;

/**
 * For changing the others beside a newcomer.
 * That is done for several of them, one after the other, so each gets less than the one search for a faster team (`logic/fasterTeam.ts`).
 */
const EFFORT: ChangeEffort = {
  triesOfNewcomer: 4,
  mostChoices: 24,
  triesOfChange: 4,
  mostSteps: 2,
  rounds: [
    { teams: 15, tries: 20 },
    { teams: 5, tries: 60 },
  ],
  lastRounds: [{ teams: 4, tries: 300 }],
};

/** For the one team without a newcomer. If it weren't as good as it can be, a newcomer would seem to help who doesn't. */
const EFFORT_WITHOUT_NEWCOMER: ChangeEffort = {
  ...EFFORT,
  mostChoices: 30,
  mostSteps: 6,
  rounds: [
    { teams: 20, tries: 20 },
    { teams: 6, tries: 80 },
  ],
  lastRounds: [{ teams: 4, tries: 400 }],
};

/**
 * Looks for the best team around somebody who isn't in it yet. It remembers what everyone has tried, so a further look at the same newcomers
 * only adds what the ones before didn't try.
 */
export class NewcomerSearch {
  private readonly trialsByNewcomer: Map<Raider, Trials> = new Map();

  constructor(
    private readonly task: SizedBossTask,
    private readonly searched: SearchedTeam,
    private readonly tries: TeamTries,
    private readonly portions: Portions,
  ) {}

  /** The team that it was given, with others in it where that helps, but without a newcomer. */
  async adjustTeam(): Promise<OwnedPokemon[]> {
    const { team, kept }: SearchedTeam = this.searched;
    const trials: Trials = new Trials(this.tries);
    const search: TeamSearch = new TeamSearch(this.listFitting(kept), this.task, trials, EFFORT_WITHOUT_NEWCOMER, kept);

    return toPokemon(await findBestFrom(team, search));
  }

  /** Those who are kept, and everyone who may stand beside all of them. */
  private listFitting(kept: RaidTeam): RaidTeam {
    return [...kept, ...this.searched.partners.filter((partner: Raider) => mayJoin(partner, kept, this.task.rules))];
  }

  /**
   * For those few who would help this team most: the team in which each only takes a place, and the best one that was found around each. A look
   * in which those who are kept may leave has to be the last one at a group, because their teams without them stay in memory.
   */
  async findTeams({ everyone, promising }: NewcomerGroup, effort: NewcomerEffort): Promise<NewcomerTeam[]> {
    const kept: RaidTeam = effort.letsKeptLeave ? [] : this.searched.kept;
    const helpfulOnes: TriedNewcomer[] = await this.chooseHelpful(
      effort.hasFirstChoice ? promising : everyone,
      kept,
      effort,
    );
    const teams: NewcomerTeam[] = [];

    for (const helpful of helpfulOnes) {
      const { newcomer, best }: TriedNewcomer = helpful;

      // The search is quick, and now and then it only makes a team worse that was better with just this one exchanged.
      for (const members of new Set([await this.findTeamAround(helpful, kept), best.team])) {
        teams.push({ newcomer: newcomer.pokemon, members: toPokemon(members) });
      }
    }

    return teams;
  }

  /** Those with whom the given team does best when they only take the place of somebody, the best first. */
  private async chooseHelpful(
    newcomers: RaidTeam,
    kept: RaidTeam,
    { rounds, mostTeams }: NewcomerEffort,
  ): Promise<TriedNewcomer[]> {
    const { broughtIn }: SearchedTeam = this.searched;
    const started: (TriedNewcomer | undefined)[] = await this.portions.map(
      newcomers.filter(({ pokemon }: Raider) => !broughtIn.has(pokemon.uid)),
      (newcomer: Raider) => this.startTrying(newcomer, kept),
    );
    const everyone: TriedNewcomer[] = started.filter((entry: TriedNewcomer | undefined) => entry !== undefined);
    await this.letTry(new Map(everyone.map((entry: TriedNewcomer) => [entry, entry.startTeams])), FIRST_TRIES);
    let left: TriedNewcomer[] = sortBestFirst(everyone);

    for (const { newcomers: most, tries } of rounds) {
      left = left.slice(0, most);
      await this.letTry(
        new Map(
          left.map((entry: TriedNewcomer) => [entry, sortByWorth(entry.startTeams).slice(0, TEAMS_PER_ROUND)] as const),
        ),
        tries,
      );
      left = sortBestFirst(left);
    }

    return left.slice(0, mostTeams);
  }

  /** Nothing for one who has no place beside those who stay. */
  private startTrying(newcomer: Raider, kept: RaidTeam): TriedNewcomer | undefined {
    const trials: Trials = this.getTrials(newcomer);
    const startTeams: TriedTeam[] = this.listStartTeams(newcomer, kept).map((team: RaidTeam) =>
      trials.getTriedTeam(team),
    );
    const [first]: TriedTeam[] = startTeams;

    return first && { newcomer, trials, startTeams, best: first };
  }

  /** Each newcomer goes on with these teams, and is known by the one of them that did best from then on. */
  private async letTry(
    teamsOfNewcomers: ReadonlyMap<TriedNewcomer, readonly TriedTeam[]>,
    tries: number,
  ): Promise<void> {
    await letTeamsTry(this.tries, [...teamsOfNewcomers.values()].flat(), tries);

    for (const [newcomer, teams] of teamsOfNewcomers) {
      newcomer.best = getEntryAt(sortByWorth(teams), 0);
    }
  }

  private getTrials(newcomer: Raider): Trials {
    const trials: Trials = this.trialsByNewcomer.get(newcomer) ?? new Trials(this.tries);
    this.trialsByNewcomer.set(newcomer, trials);

    return trials;
  }

  /** The newcomer comes first in each of them. */
  private listStartTeams(newcomer: Raider, kept: RaidTeam): RaidTeam[] {
    const { rules, most }: SizedBossTask = this.task;
    const { team, partners }: SearchedTeam = this.searched;

    if (kept.length === most || !mayJoin(newcomer, kept, rules)) {
      return [];
    }

    const fitting: RaidTeam = team.filter((member: Raider) => mayJoin(member, [newcomer], rules));

    // By the rules somebody has to go for the newcomer, so there is nothing to choose.
    if (fitting.length < team.length) {
      return [fillTeam([newcomer, ...kept, ...fitting, ...partners], team.length, rules)];
    }

    const exchanged: RaidTeam[] = team
      .filter((member: Raider) => !kept.includes(member))
      .map((leaving: Raider) => [newcomer, ...team.filter((member: Raider) => member !== leaving)]);

    return team.length < most ? [[newcomer, ...team], ...exchanged] : exchanged;
  }

  /** The best team with this newcomer, whoever the others are. */
  private async findTeamAround({ newcomer, trials, best }: TriedNewcomer, kept: RaidTeam): Promise<RaidTeam> {
    const staying: RaidTeam = [newcomer, ...kept];

    return findBestFrom(best.team, new TeamSearch(this.listFitting(staying), this.task, trials, EFFORT, staying));
  }
}

async function findBestFrom(team: RaidTeam, search: TeamSearch): Promise<RaidTeam> {
  const [best = team]: RaidTeam[] = await search.improveFrom(team);

  return best;
}

function sortBestFirst(newcomers: readonly TriedNewcomer[]): TriedNewcomer[] {
  return sortByRating(
    newcomers.map((entry: TriedNewcomer): [TriedNewcomer, number] => [entry, calculateMeanWorth(entry.best)]),
  );
}
