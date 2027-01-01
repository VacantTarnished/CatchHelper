import type { FallChances } from "../../../estimates/model/types/fallChances";
import { SEEDS_OF_ESTIMATE } from "../../../estimates/seeds";
import type { Fighter } from "../../../fights/model/interfaces/fighter";
import { RULES } from "../../../game/data/gameData";
import type { Theme } from "../../../game/data/model/interfaces/theme";
import type { Portions } from "../../../pacing/portions";
import { findDangerousFloor } from "./dangerousFloor";
import type { Stage } from "./model/interfaces/stage";
import { Runs } from "./runs";
import { createFirstStage, createGuardedStage } from "./stages";

/** With other random numbers each end of the range then moves by one or two floors on average, and by 19 at most in our trials. */
const RUNS: number = 300;
/** Also when hardly any team gets as far as a stage. */
const FEWEST_RUNS: number = 50;
/** The last few runs change neither the range nor the start. */
const NEGLIGIBLE_SHARE: number = 0.01;

/** Where a team falls, by the floor it starts on. Runs from different floors share the stages that they have in common. */
export class Falls {
  private readonly runs: Runs;
  private readonly knownShares: Map<string, Float64Array> = new Map();
  private dangerousFloor: number | undefined = undefined;

  constructor(
    theme: Theme,
    team: readonly Fighter[],
    private readonly portions: Portions,
  ) {
    this.runs = new Runs(theme, SEEDS_OF_ESTIMATE);
    this.runs.bringTeam(team);
  }

  async calculateChances(start: number): Promise<FallChances> {
    const chances: FallChances = new Float64Array(RULES.lastFloor + 1);
    let stage: Stage = await this.getFirstDangerousStage(start);
    let standing: number = 1;

    while (standing > NEGLIGIBLE_SHARE && stage.lastFloor <= RULES.lastFloor) {
      const shares: Float64Array = await this.getShares(stage, Math.max(FEWEST_RUNS, Math.round(RUNS * standing)));
      let standingAfter: number = standing;

      for (const [place, share] of shares.entries()) {
        const floor: number = stage.firstFloor + place;
        chances[floor] = (chances[floor] ?? 0) + standing * share;
        standingAfter -= standing * share;
      }

      standing = standingAfter;
      stage = createGuardedStage(stage.lastFloor);
    }

    // The few that are left count for the floor that they have reached.
    chances[stage.firstFloor] = (chances[stage.firstFloor] ?? 0) + standing;

    return chances;
  }

  /** The floors before it need no runs. A first guard that is dangerous says nothing about the floors before that one. */
  private async getFirstDangerousStage(start: number): Promise<Stage> {
    this.dangerousFloor ??= await findDangerousFloor(this.runs, this.portions);
    const safeBefore: boolean = this.dangerousFloor > RULES.guardEvery && this.dangerousFloor > start;

    return safeBefore ? createGuardedStage(this.dangerousFloor) : createFirstStage(start);
  }

  /** The number of runs is that of those still standing. More would make a late stage more exact than it needs to be. */
  private async getShares(stage: Stage, runCount: number): Promise<Float64Array> {
    const key: string = `${stage.firstFloor} ${stage.guarded}`;
    const known: Float64Array | undefined = this.knownShares.get(key);

    if (known !== undefined) {
      return known;
    }

    const shares: Float64Array = await this.simulateShares(stage, runCount);
    this.knownShares.set(key, shares);

    return shares;
  }

  /** For each floor of the stage the share of the runs that end on it. */
  private async simulateShares(stage: Stage, runCount: number): Promise<Float64Array> {
    const { firstFloor, lastFloor }: Stage = stage;
    const falls: Float64Array = new Float64Array(lastFloor - firstFloor + 1);

    for (let run: number = 0; run < runCount; run++) {
      await this.portions.pauseWhenDue();
      const fall: number | undefined = this.runs.findFall(stage);

      if (fall !== undefined) {
        falls[fall - firstFloor] = (falls[fall - firstFloor] ?? 0) + 1;
      }
    }

    return falls.map((count: number) => count / runCount);
  }
}
