import type { Fighter } from "../../model/interfaces/fighter";
import { Matchup } from "./matchup";

/**
 * Every pair that has met, so that the same two are never worked out twice. The pairs of a fighter are forgotten together with the fighter.
 */
export class Matchups {
  private readonly byAttacker: WeakMap<Fighter, WeakMap<Fighter, Matchup>> = new WeakMap();

  constructor(private readonly typeFactors: ReadonlyMap<number, number>) {}

  get(attacker: Fighter, target: Fighter): Matchup {
    let byTarget: WeakMap<Fighter, Matchup> | undefined = this.byAttacker.get(attacker);

    if (byTarget === undefined) {
      byTarget = new WeakMap();
      this.byAttacker.set(attacker, byTarget);
    }

    let matchup: Matchup | undefined = byTarget.get(target);

    if (matchup === undefined) {
      matchup = new Matchup(attacker, target, this.typeFactors);
      byTarget.set(target, matchup);
    }

    return matchup;
  }
}
