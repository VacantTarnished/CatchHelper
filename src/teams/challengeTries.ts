import type { Portions } from "../pacing/portions";
import type { Raider } from "./logic/model/interfaces/raider";
import type { Challenge } from "./model/interfaces/challenge";
import type { TeamTries } from "./model/interfaces/teamTries";
import type { TryOrder } from "./model/interfaces/tryOrder";

/** Lets one team after the other try a challenge, in the thread that asks for it. */
export class ChallengeTries implements TeamTries {
  constructor(
    private readonly challenge: Challenge,
    private readonly portions: Portions,
  ) {}

  get enough(): number {
    return this.challenge.enough;
  }

  async letTry(orders: readonly TryOrder[]): Promise<number[][]> {
    const worths: number[][] = [];

    for (const order of orders) {
      worths.push(await this.letTeamTry(order));
    }

    return worths;
  }

  private letTeamTry({ team, from, to }: TryOrder): Promise<number[]> {
    this.challenge.bringTeam(team.map(({ fighter }: Raider) => fighter));

    return this.portions.map(Array(to - from).keys(), (tried: number) => this.challenge.tryOnce(from + tried));
  }
}
