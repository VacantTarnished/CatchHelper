import type { BossSetup } from "../../bossFights/model/interfaces/bossSetup";
import type { FightOrder } from "../../bossFights/model/interfaces/fightOrder";
import type { FightOutcome } from "../../bossFights/model/interfaces/fightOutcome";
import type { FightRunner } from "../../bossFights/model/interfaces/fightRunner";
import type { TeamTries } from "../model/interfaces/teamTries";
import type { TryOrder } from "../model/interfaces/tryOrder";
import { SEEDS_OF_SEARCH } from "../seeds";
import { toPokemon } from "./raiders";
import { rateSpeed, rateSuccess, SUCCESS_OF_SURE_WINNERS } from "./worthOfFight";

/** Lets teams try to beat a boss. */
export class BossTries implements TeamTries {
  private constructor(
    private readonly setup: BossSetup,
    private readonly fights: FightRunner,
    readonly enough: number,
    private readonly rate: (outcome: FightOutcome) => number,
  ) {}

  /** For the team that wins most often. */
  static forSuccess(setup: BossSetup, fights: FightRunner): BossTries {
    return new BossTries(setup, fights, SUCCESS_OF_SURE_WINNERS, rateSuccess);
  }

  /** For the team that wins soonest at this pace of the game. However fast one is, another one can be faster. */
  static forSpeed(setup: BossSetup, pace: number, fights: FightRunner): BossTries {
    return new BossTries(setup, fights, Infinity, (outcome: FightOutcome) => rateSpeed(outcome, pace));
  }

  async letTry(orders: readonly TryOrder[]): Promise<number[][]> {
    const outcomes: FightOutcome[][] = await this.fights.run(orders.map((order: TryOrder) => this.toFightOrder(order)));

    return outcomes.map((ofTeam: FightOutcome[]) => ofTeam.map(this.rate));
  }

  private toFightOrder({ team, from, to }: TryOrder): FightOrder {
    return {
      setup: this.setup,
      team: toPokemon(team),
      seed: SEEDS_OF_SEARCH.fights,
      from,
      to,
    };
  }
}
