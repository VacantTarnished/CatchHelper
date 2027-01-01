import type { Fighter } from "../../../fights/model/interfaces/fighter";
import { RULES } from "../../../game/data/gameData";
import type { Theme } from "../../../game/data/model/interfaces/theme";
import type { Portions } from "../../../pacing/portions";
import { SEEDS_OF_SEARCH } from "../../../teams/seeds";
import { findDangerousFloor } from "../floors/dangerousFloor";
import { Runs } from "../floors/runs";
import type { Finalist } from "./model/interfaces/finalist";

/** With more of them the choice of the plan was no better in our trials. */
const RUNS_PER_TEAM: number = 100;

/** Lets teams go into one slot to compare how far they get. */
export class SlotTrials {
  private readonly runs: Runs;
  private readonly known: Map<string, number> = new Map();

  constructor(
    theme: Theme,
    private readonly portions: Portions,
  ) {
    this.runs = new Runs(theme, SEEDS_OF_SEARCH);
  }

  /** The floor that the team falls on, on average. 0 for a slot that gets nobody. */
  async calculateMeanFall(team: readonly Finalist[]): Promise<number> {
    if (team.length === 0) {
      return 0;
    }

    const key: string = getTeamKey(team);
    const mean: number = this.known.get(key) ?? (await this.letFight(team));
    this.known.set(key, mean);

    return mean;
  }

  private async letFight(team: readonly Finalist[]): Promise<number> {
    this.runs.bringTeam(team.map(({ fighter }: Finalist): Fighter => fighter));
    // Every team begins where its own danger does. From where another one's does, a weaker team would seem to get too far.
    const firstFloor: number = await findDangerousFloor(this.runs, this.portions);
    let sum: number = 0;

    for (let run: number = 0; run < RUNS_PER_TEAM; run++) {
      await this.portions.pauseWhenDue();
      sum += this.runs.findFall({ firstFloor, lastFloor: RULES.lastFloor, guarded: true }) ?? RULES.lastFloor;
    }

    return sum / RUNS_PER_TEAM;
  }
}

/** The same for the same team, whatever the order of its members. Here nobody has two versions with other attacks switched off, so the uid is enough. */
function getTeamKey(team: readonly Finalist[]): string {
  return team
    .map(({ pokemon }: Finalist) => pokemon.uid)
    .sort()
    .join(" ");
}
