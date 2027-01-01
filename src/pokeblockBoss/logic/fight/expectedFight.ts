import { POKEBLOCK_FIGHT } from "../../../game/data/bosses/pokeblockFight";
import { getEntryAt } from "../../../lists/entryAt";
import { LUCK_RANGE, MEAN_LUCK } from "../attackers/damage";
import type { Attacker } from "../attackers/model/interfaces/attacker";
import type { BossMove } from "../boss/model/interfaces/bossMove";
import type { DayBoss } from "../boss/model/interfaces/dayBoss";
import { ATTACKS_PER_SECOND } from "./attackRate";
import { calculateChanceOfStanding } from "./standing";

/** How far the luck of a single hit spreads around its mean, as a share of the mean squared. */
const VARIANCE_OF_LUCK: number = LUCK_RANGE ** 2 / 12 / MEAN_LUCK ** 2;

/**
 * One fight of a team against the boss as it goes on average. Nothing is drawn: each Pokémon stands to the share that is likely by
 * then, deals that share of its damage and draws that share of the boss's strikes.
 */
export class ExpectedFight {
  private readonly chances: number[];
  private readonly meanHarm: number[];
  private readonly variances: number[];
  private standing: number;
  private bar: number = 0;
  private hitPointsLeft: number;

  constructor(
    private readonly team: readonly Attacker[],
    private readonly boss: DayBoss,
  ) {
    this.chances = team.map(() => 1);
    this.meanHarm = team.map(() => 0);
    this.variances = team.map(() => 0);
    this.standing = team.length;
    this.hitPointsLeft = this.getHitPointsOfBar();
  }

  private getHitPointsOfBar(): number {
    return getEntryAt(this.boss.bars, this.bar).hitPoints;
  }

  /**
   * How many bars the team empties, with the part of the last one. It is only for comparing teams and never shown. The boss uses its
   * moves in order, starting with this one.
   */
  run(firstMove: number): number {
    const { moves, timeBetweenStrikes }: DayBoss = this.boss;
    const { duration }: typeof POKEBLOCK_FIGHT = POKEBLOCK_FIGHT;
    // The fight is over before a strike that would come right at its end.
    const strikes: number = Math.ceil(duration / timeBetweenStrikes) - 1;

    for (let strike: number = 0; strike < strikes; strike++) {
      this.attack(timeBetweenStrikes);
      this.takeStrike((firstMove + strike) % moves.length);
    }

    this.attack(duration - strikes * timeBetweenStrikes);

    return this.bar + 1 - this.hitPointsLeft / this.getHitPointsOfBar();
  }

  /** The last bar has no end here, so that of two teams that empty it the stronger one still counts more. */
  private attack(seconds: number): void {
    let secondsLeft: number = seconds;
    let damage: number = this.calculateDamagePerSecond();

    while (this.bar < this.boss.bars.length - 1 && damage * secondsLeft >= this.hitPointsLeft) {
      secondsLeft -= this.hitPointsLeft / damage;
      this.bar++;
      this.hitPointsLeft = this.getHitPointsOfBar();
      damage = this.calculateDamagePerSecond();
    }

    this.hitPointsLeft -= damage * secondsLeft;
  }

  private calculateDamagePerSecond(): number {
    let damage: number = 0;

    for (const [place, { damageByBar }] of this.team.entries()) {
      damage += getEntryAt(this.chances, place) * getEntryAt(damageByBar, this.bar);
    }

    return damage * ATTACKS_PER_SECOND;
  }

  private takeStrike(moveNumber: number): void {
    const { hitsAll }: BossMove = getEntryAt(this.boss.moves, moveNumber);
    const chanceOfHit: number = hitsAll ? 1 : 1 / Math.max(1, this.standing);
    this.standing = 0;

    for (const [place, { hitPoints, harmByBar }] of this.team.entries()) {
      const harm: number = getEntryAt(getEntryAt(harmByBar, this.bar), moveNumber);
      const meanHarm: number = getEntryAt(this.meanHarm, place) + chanceOfHit * harm;
      const variance: number =
        getEntryAt(this.variances, place) + chanceOfHit * harm ** 2 * (1 - chanceOfHit + VARIANCE_OF_LUCK);
      const chance: number = calculateChanceOfStanding(hitPoints, meanHarm, variance);

      this.meanHarm[place] = meanHarm;
      this.variances[place] = variance;
      this.chances[place] = chance;
      this.standing += chance;
    }
  }
}

/** How far a team gets on average. The game draws with which move the boss starts. */
export function calculateProgress(team: readonly Attacker[], boss: DayBoss): number {
  const progress: number[] = boss.moves.map((_: BossMove, firstMove: number) =>
    new ExpectedFight(team, boss).run(firstMove),
  );

  return progress.reduce((sum: number, bars: number) => sum + bars, 0) / progress.length;
}
