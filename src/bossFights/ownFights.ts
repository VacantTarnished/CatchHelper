import type { Portions } from "../pacing/portions";
import type { BossSetup } from "./model/interfaces/bossSetup";
import type { FightOrder } from "./model/interfaces/fightOrder";
import type { FightOutcome } from "./model/interfaces/fightOutcome";
import type { FightRunner } from "./model/interfaces/fightRunner";
import { RepeatedFight } from "./repeatedFight";

/** Fights everything right here, in the thread that asks for it. */
export class OwnFights implements FightRunner {
  private readonly fights: WeakMap<BossSetup, RepeatedFight> = new WeakMap();

  constructor(private readonly portions: Portions) {}

  prepare(): void {
    // Nobody else has to get ready.
  }

  async run(orders: readonly FightOrder[]): Promise<FightOutcome[][]> {
    const outcomes: FightOutcome[][] = [];

    for (const order of orders) {
      outcomes.push(await this.fightAll(order));
    }

    return outcomes;
  }

  private async fightAll({ setup, team, seed, from, to }: FightOrder): Promise<FightOutcome[]> {
    const fight: RepeatedFight = this.getFight(setup);
    const outcomes: FightOutcome[] = [];
    fight.bringTeam(team);

    for (let place: number = from; place < to; place++) {
      if (this.portions.isUsedUp()) {
        await this.portions.pauseWhenDue();
        // Another search can have brought its team during the pause.
        fight.bringTeam(team);
      }

      outcomes.push(fight.fightOnce(seed, place));
    }

    return outcomes;
  }

  private getFight(setup: BossSetup): RepeatedFight {
    const fight: RepeatedFight = this.fights.get(setup) ?? new RepeatedFight(setup);
    this.fights.set(setup, fight);

    return fight;
  }
}
