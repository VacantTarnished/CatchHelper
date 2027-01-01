import { POKEBLOCK_FIGHT } from "../../../game/data/bosses/pokeblockFight";
import { USUAL_FACTOR } from "../../../game/stats/usualFactor";
import { getEntryAt } from "../../../lists/entryAt";
import type { RandomNumbers } from "../../../random/randomNumbers";
import { CRITICAL_FACTOR, LUCK_RANGE, MEAN_CRITICAL_FACTOR, MEAN_LUCK, WORST_LUCK } from "../attackers/damage";
import type { Attacker } from "../attackers/model/interfaces/attacker";
import type { BossMove } from "../boss/model/interfaces/bossMove";
import type { DayBoss } from "../boss/model/interfaces/dayBoss";
import type { DrawnMember } from "./model/interfaces/drawnMember";

/** One fight of a team against the boss as it could go, with luck of our own. */
export class DrawnFight {
  private standing: DrawnMember[];
  private nextStrike: number;
  private nextMove: number;
  private bar: number = 0;
  private hitPointsLeft: number;

  constructor(
    team: readonly Attacker[],
    private readonly boss: DayBoss,
    private readonly random: RandomNumbers,
  ) {
    this.standing = team.map((attacker: Attacker, place: number) => createMember(attacker, place / team.length));
    this.nextStrike = boss.timeBetweenStrikes;
    this.nextMove = this.random.drawWholeNumberBelow(boss.moves.length);
    this.hitPointsLeft = this.getHitPointsOfBar();
  }

  private getHitPointsOfBar(): number {
    return getEntryAt(this.boss.bars, this.bar).hitPoints;
  }

  /** Gives the place of the bar that the boss has at the end, which is how many the team has emptied. */
  run(): number {
    while (this.canEmptyBar() && this.standing.length > 0) {
      const member: DrawnMember = this.findNextMember();
      const attackTime: number = Math.min(member.nextAttack, member.nextSpecial);
      const nextTime: number = Math.min(attackTime, this.nextStrike);

      if (nextTime >= POKEBLOCK_FIGHT.duration) {
        return this.bar;
      }

      if (this.nextStrike <= attackTime) {
        this.strike();
      } else {
        this.attack(member, attackTime);
      }
    }

    return this.bar;
  }

  /** The last bar never counts as emptied. */
  private canEmptyBar(): boolean {
    return this.bar < this.boss.bars.length - 1;
  }

  private findNextMember(): DrawnMember {
    let next: DrawnMember = getEntryAt(this.standing, 0);
    let timeOfNext: number = Infinity;

    for (const member of this.standing) {
      const time: number = Math.min(member.nextAttack, member.nextSpecial);

      if (time < timeOfNext) {
        next = member;
        timeOfNext = time;
      }
    }

    return next;
  }

  private strike(): void {
    const { moves, timeBetweenStrikes }: DayBoss = this.boss;
    const { hitsAll }: BossMove = getEntryAt(moves, this.nextMove);
    const targets: readonly DrawnMember[] = hitsAll
      ? this.standing
      : [getEntryAt(this.standing, this.random.drawWholeNumberBelow(this.standing.length))];

    for (const target of targets) {
      const harm: number = getEntryAt(getEntryAt(target.attacker.harmByBar, this.bar), this.nextMove);
      target.hitPointsLeft -= harm * this.drawLuck();
    }

    this.standing = this.standing.filter(({ hitPointsLeft }: DrawnMember) => hitPointsLeft > 0);
    this.nextMove = (this.nextMove + 1) % moves.length;
    this.nextStrike += timeBetweenStrikes;
  }

  /** As a share of the mean, which is what is known of every hit. */
  private drawLuck(): number {
    return (WORST_LUCK + LUCK_RANGE * this.random.drawNumber()) / MEAN_LUCK;
  }

  private attack(member: DrawnMember, now: number): void {
    const { timeBetweenAttacks, timeBetweenSpecials, specialFactor, pauseAfterSpecial }: typeof POKEBLOCK_FIGHT =
      POKEBLOCK_FIGHT;

    if (member.nextSpecial <= member.nextAttack) {
      this.dealDamage(member, specialFactor);
      member.nextSpecial = now + timeBetweenSpecials;
      member.nextAttack = Math.max(member.nextAttack, now + pauseAfterSpecial);
    } else {
      this.dealDamage(member, USUAL_FACTOR);
      member.nextAttack = now + timeBetweenAttacks * this.drawPause();
    }
  }

  /** What is left of a hit goes on to the next bar. */
  private dealDamage({ attacker }: DrawnMember, factor: number): void {
    const critical: boolean = this.random.drawNumber() < POKEBLOCK_FIGHT.criticalChance;
    const criticalFactor: number = (critical ? CRITICAL_FACTOR : USUAL_FACTOR) / MEAN_CRITICAL_FACTOR;
    this.hitPointsLeft -= getEntryAt(attacker.damageByBar, this.bar) * factor * criticalFactor * this.drawLuck();

    while (this.hitPointsLeft <= 0 && this.canEmptyBar()) {
      this.bar++;
      this.hitPointsLeft += this.getHitPointsOfBar();
    }
  }

  /** As a share of the mean time between two attacks. */
  private drawPause(): number {
    return POKEBLOCK_FIGHT.shortestPause + POKEBLOCK_FIGHT.pauseSpread * this.random.drawNumber();
  }
}

/** The Pokémon of a team begin one after the other. `share` is how many of them are before this one. */
function createMember(attacker: Attacker, share: number): DrawnMember {
  const {
    firstAttack,
    timeBetweenAttacks,
    timeBetweenSpecials,
    firstSpecialShare,
    specialSpread,
  }: typeof POKEBLOCK_FIGHT = POKEBLOCK_FIGHT;

  return {
    attacker,
    hitPointsLeft: attacker.hitPoints,
    nextAttack: firstAttack + share * timeBetweenAttacks,
    nextSpecial: timeBetweenSpecials * (firstSpecialShare + specialSpread * share),
  };
}
