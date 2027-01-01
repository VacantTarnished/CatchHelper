import { FIGHT_RULES, FIGHT_TIMES } from "../../../game/data/gameData";
import type { RandomNumbers } from "../../../random/randomNumbers";
import type { Combatant } from "../combatants/combatant";
import { drawLiving } from "../combatants/drawLiving";
import { ConditionCode } from "../conditions/model/enums/conditionCode";
import type { AttackTable } from "../matchups/attackTable";
import type { PreparedAttack } from "../matchups/model/interfaces/preparedAttack";
import type { FightClock } from "../rounds/fightClock";
import type { Attacks } from "../turns/attacks";
import type { BossMoves } from "./bossMoves";

/** The game adds up shares of the rage, so the sum can be a little below the full number. */
const TOLERANCE: number = 1e-9;

/** Stands for no place in a list. */
const NONE: number = -1;

/** How a boss answers a hit: usually with a weak counter against one, and when its rage is full with a strike against all. */
export class BossAnswer {
  /** How well each attack does against all together. Always the same list, because it is filled anew thousands of times. */
  private readonly worths: Float64Array;
  private rage: number = 0;

  constructor(
    private readonly random: RandomNumbers,
    private readonly clock: FightClock,
    private readonly attacks: Attacks,
    private moves: BossMoves,
    attackCount: number,
  ) {
    this.worths = new Float64Array(attackCount);
  }

  startFight(): void {
    this.rage = 0;
  }

  /** From now on, for a boss that has taken another form. */
  useMoves(moves: BossMoves): void {
    this.moves = moves;
  }

  answer(boss: Combatant, team: readonly Combatant[], damageFactor: number): void {
    if (this.isHeldBack(boss)) {
      return;
    }

    this.rage += calculateRageOfHit(team);

    if (this.rage >= FIGHT_RULES.rageHits - TOLERANCE) {
      this.rage = 0;
      this.strikeEveryone(boss, team, damageFactor * FIGHT_RULES.burstPower);
    } else {
      this.counter(boss, team, damageFactor * FIGHT_RULES.counterPower);
    }
  }

  private isHeldBack({ condition }: Combatant): boolean {
    switch (condition) {
      case ConditionCode.Sleep:
      case ConditionCode.Freeze:
        return true;
      case ConditionCode.Paralysis:
        return this.random.drawNumber() < FIGHT_RULES.bossCounterBlockedChance;
      default:
        return false;
    }
  }

  private strikeEveryone(boss: Combatant, team: readonly Combatant[], damageFactor: number): void {
    this.clock.addTime(FIGHT_TIMES.strikeOnAll);
    const placeOfBest: number = this.moves.hasBurst() ? NONE : findPlaceOfBestAgainstAll(boss, team, this.worths);

    for (const target of team) {
      if (target.canFight()) {
        const table: AttackTable = boss.getAttacksOn(target);
        const attack: PreparedAttack = this.moves.findBurst(table) ?? table.attacks[placeOfBest] ?? table.struggle;

        this.attacks.strikeTogether(boss, target, attack, damageFactor);
      }
    }
  }

  private counter(boss: Combatant, team: readonly Combatant[], damageFactor: number): void {
    const target: Combatant | undefined = drawLiving(team, this.random);

    if (target !== undefined) {
      this.attacks.strike(boss, target, this.moves.getCounter(boss.getAttacksOn(target)), damageFactor);
    }
  }
}

/** Few make it as angry in a round as a full team, so each hit counts for more as soon as somebody faints. */
function calculateRageOfHit(team: readonly Combatant[]): number {
  let livingCount: number = 0;

  for (const member of team) {
    if (member.isAlive()) {
      livingCount++;
    }
  }

  return FIGHT_RULES.teamSize / Math.min(livingCount, FIGHT_RULES.teamSize);
}

/** The place among the attacks of the boss, or `NONE` when none of them can hurt anybody. `worths` has room for each of them. */
function findPlaceOfBestAgainstAll(boss: Combatant, team: readonly Combatant[], worths: Float64Array): number {
  worths.fill(0);

  for (const target of team) {
    if (target.canFight()) {
      addWorths(boss.getAttacksOn(target).worths, worths);
    }
  }

  let best: number = NONE;
  let highestWorth: number = 0;

  for (let place: number = 0; place < worths.length; place++) {
    const worth: number = worths[place] ?? 0;

    if (worth > highestWorth) {
      best = place;
      highestWorth = worth;
    }
  }

  return best;
}

function addWorths(added: Float64Array, worths: Float64Array): void {
  for (let place: number = 0; place < added.length; place++) {
    worths[place] = (worths[place] ?? 0) + (added[place] ?? 0);
  }
}
