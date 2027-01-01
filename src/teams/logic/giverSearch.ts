import type { FightRunner } from "../../bossFights/model/interfaces/fightRunner";
import type { ChangeEffort } from "../model/interfaces/changeEffort";
import { BossTries } from "./bossTries";
import type { Raider } from "./model/interfaces/raider";
import type { TriedTeam } from "./model/interfaces/triedTeam";
import type { RaidTeam } from "./model/types/raidTeam";
import type { SizedBossTask } from "./model/types/sizedBossTask";
import { toPokemon } from "./raiders";
import { TeamSearch } from "./teamSearch";
import type { TeamSuccess } from "./teamSuccess";
import { Trials } from "./trials";

/** A second one never was worth it in our trials: in 207 searches it brought 2 of 100 wins at most. */
const MOST_GIVERS: number = 1;

const EFFORT_OF_FIRST_LOOK: Pick<ChangeEffort, "mostSteps" | "lastRounds"> = {
  mostSteps: 1,
  lastRounds: [{ teams: 4, tries: 300 }],
};

/** Goes on from the best team with those who only give the boss conditions (`src/switches/statusGivers.ts`). */
export class GiverSearch {
  constructor(
    private readonly raiders: RaidTeam,
    private readonly givers: RaidTeam,
    private readonly task: SizedBossTask,
    /** As much as for the team itself. With less it missed some who were worth it. */
    private readonly effort: ChangeEffort,
    private readonly success: TeamSuccess,
    private readonly fights: FightRunner,
  ) {}

  /** The same team when nobody of them makes it win so much more often that it is worth the clicks. */
  async find(best: RaidTeam): Promise<RaidTeam> {
    if (this.givers.length === 0 || (await this.success.leavesNothingToGain(toPokemon(best)))) {
      return best;
    }

    const exchanged: RaidTeam = await this.exchangeOne(best);

    if (await this.success.looksFarWorse(toPokemon(exchanged), toPokemon(best))) {
      return best;
    }

    const team: RaidTeam = await this.adjustOthers(best);

    return (await this.success.isWorthSwitching(toPokemon(team), toPokemon(best))) ? team : best;
  }

  /** The team with one of them in the place of a member, or beside all of them. It soon shows whether the long search can be worth it. */
  private async exchangeOne(team: RaidTeam): Promise<RaidTeam> {
    const effort: ChangeEffort = { ...this.effort, ...EFFORT_OF_FIRST_LOOK };
    const [best = team]: RaidTeam[] = await new TeamSearch(
      this.givers,
      this.task,
      this.createTrials(),
      effort,
    ).improveFrom(team);

    return best;
  }

  private createTrials(): Trials {
    return new Trials(BossTries.forSuccess(this.task, this.fights));
  }

  /** The best team with one of them or none, whoever the others are. */
  private async adjustOthers(team: RaidTeam): Promise<RaidTeam> {
    const trials: Trials = this.createTrials();
    await new TeamSearch([...this.raiders, ...this.givers], this.task, trials, this.effort).improveFrom(team);
    const [best]: TriedTeam[] = await trials.findBest(this.effort.lastRounds, (tried: RaidTeam) =>
      this.hasFewGivers(tried),
    );

    return best === undefined ? team : best.team;
  }

  private hasFewGivers(team: RaidTeam): boolean {
    return team.filter((member: Raider) => this.givers.includes(member)).length <= MOST_GIVERS;
  }
}
