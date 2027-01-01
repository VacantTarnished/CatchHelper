import { FIGHT_RULES, FIGHT_TIMES } from "../game/data/gameData";
import type { WaitingTime } from "../game/data/model/interfaces/waitingTime";
import { getEntryAt } from "../lists/entryAt";
import { RandomNumbers } from "../random/randomNumbers";
import { BossAnswer } from "./logic/bosses/bossAnswer";
import { BossForms } from "./logic/bosses/bossForms";
import { BossMoves } from "./logic/bosses/bossMoves";
import { calculateBossHitPoints, calculateBossPower, calculateTeamStrength } from "./logic/bosses/bossStrength";
import type { BossForm } from "./logic/bosses/model/interfaces/bossForm";
import { Combatant } from "./logic/combatants/combatant";
import { drawLiving } from "./logic/combatants/drawLiving";
import { sendOpponents, sendTeam } from "./logic/combatants/lineup";
import { Conditions } from "./logic/conditions/conditions";
import type { Matchup } from "./logic/matchups/matchup";
import { Matchups } from "./logic/matchups/matchups";
import type { PreparedAttack } from "./logic/matchups/model/interfaces/preparedAttack";
import { FightClock } from "./logic/rounds/fightClock";
import { Attacks } from "./logic/turns/attacks";
import { TurnOrder } from "./logic/turns/turnOrder";
import { StalemateRule } from "./model/enums/stalemateRule";
import type { BossRules } from "./model/interfaces/bossRules";
import type { Fighter } from "./model/interfaces/fighter";
import type { FightKind } from "./model/interfaces/fightKind";

const OWN_DAMAGE_FACTOR: number = 1;
const PLACES_OF_DOUBLE: number = 2;
/** The game varies a little which opponent looks best to attack. */
const LOWEST_AIM: number = 0.95;
const AIM_RANGE: number = 0.1;

/**
 * Fights by the game's rules, turn by turn, with random numbers of our own. A team keeps its wounds from one fight to the
 * next, so a whole run through several opponents can be fought too. The same seed always gives the same fights. They tell
 * how a team does on average, never what the game will draw.
 */
export class Fight {
  private readonly random: RandomNumbers;
  private readonly clock: FightClock = new FightClock();
  private readonly matchups: Matchups;
  private readonly conditions: Conditions;
  private readonly attacks: Attacks;
  private readonly turnOrder: TurnOrder;
  private team: readonly Combatant[] = [];
  private opponents: readonly Combatant[] = [];
  /** Whom the opponents stand for, to notice when the same ones come again. */
  private opponentFighters: readonly Fighter[] = [];
  private bossAnswer: BossAnswer | undefined = undefined;
  /** Only for a boss with several. */
  private bossForms: BossForms | undefined = undefined;
  private opponentDamageFactor: number;
  private answerDamageFactor: number = 0;
  private places: number;

  constructor(
    private readonly kind: FightKind,
    /** Where the luck starts. Needless for who calls `startLuck` before each fight. */
    seed: number = 0,
  ) {
    this.random = new RandomNumbers(seed);
    this.matchups = new Matchups(kind.typeFactors);
    this.conditions = new Conditions(this.random, this.clock, kind.boss, kind.trainer);
    this.attacks = new Attacks(this.random, this.clock, this.conditions);
    this.turnOrder = new TurnOrder(this.random);
    this.opponentDamageFactor = kind.opponentDamage;
    this.places = kind.places;
  }

  /** How long the last fight took. */
  get rounds(): number {
    return this.clock.rounds;
  }

  /** How long the game shows such a fight, from the first turn to the last. */
  get time(): WaitingTime {
    return this.clock.time;
  }

  /** From now on this team fights, healthy and rested. Two equally good ones go in the order of the list. */
  bringTeam(team: readonly Fighter[]): void {
    this.team = team.map(
      (fighter: Fighter, place: number) => new Combatant(fighter, place, true, false, fighter.stats.hitPoints),
    );
    // Whoever they are, they have to meet the new team.
    this.opponentFighters = [];
    this.opponents = [];
  }

  /**
   * From here on the luck is that of this seed, whatever was fought before.
   * So fights can be shared out, and each still ends the same when the team starts anew too.
   */
  startLuck(seed: number): void {
    this.random.startAnew(seed);
  }

  /** The same team once more, as if it had never fought. */
  startAnew(): void {
    for (const member of this.team) {
      member.renew();
    }
  }

  /** A camp or any other rest: everyone is healthy again, also those who had fainted. */
  healTeam(): void {
    for (const member of this.team) {
      member.heal();
    }
  }

  /**
   * Fights until one side has nobody left. Returns whether the team goes on.
   * A boss with several forms (`burstMovesOfForms`) comes as the list of them.
   */
  fightAgainst(opponents: readonly Fighter[]): boolean {
    this.prepare(opponents);

    while (!this.isStalemate()) {
      if (this.fightRound()) {
        return isAnyoneAlive(this.team);
      }
    }

    return this.decideStalemate();
  }

  private prepare(opponents: readonly Fighter[]): void {
    if (opponents !== this.opponentFighters) {
      this.meet(opponents);
    }

    for (const opponent of this.opponents) {
      opponent.renew();
      opponent.prepareForNextFight();
    }

    for (const member of this.team) {
      member.prepareForNextFight();
    }

    this.clock.start();
    this.places = this.isDouble() ? PLACES_OF_DOUBLE : this.kind.places;
    this.bossAnswer?.startFight();
    this.bossForms?.startFight();
    sendOpponents(this.opponents, this.places);
    sendTeam(this.team, this.opponents, this.places);
  }

  private meet(opponents: readonly Fighter[]): void {
    const { boss }: FightKind = this.kind;

    this.opponentFighters = opponents;

    if (boss === undefined) {
      this.opponents = opponents.map(
        (fighter: Fighter, place: number) => new Combatant(fighter, place, false, false, fighter.stats.hitPoints),
      );

      for (const opponent of this.opponents) {
        opponent.matchups = this.matchWithTeam(opponent.fighter);
      }
    } else {
      this.meetBoss(opponents, boss);
    }

    for (const member of this.team) {
      member.matchups = opponents.map((opponent: Fighter) => this.matchups.get(member.fighter, opponent));
    }
  }

  private matchWithTeam(opponent: Fighter): Matchup[] {
    return this.team.map(({ fighter }: Combatant) => this.matchups.get(opponent, fighter));
  }

  private meetBoss(fighters: readonly Fighter[], rules: BossRules): void {
    const teamStrength: number = calculateTeamStrength(this.team.map(({ fighter }: Combatant) => fighter));
    const power: number = calculateBossPower(rules, teamStrength);
    const forms: BossForm[] = fighters.map((fighter: Fighter, place: number) => ({
      fighter,
      place,
      matchups: this.matchWithTeam(fighter),
      moves: new BossMoves(rules, fighter.sources.species.types, place),
    }));
    const { fighter, place, matchups, moves }: BossForm = getEntryAt(forms, 0);
    // The forms of a boss all have the same stats.
    const hitPoints: number = calculateBossHitPoints(fighter, this.kind, rules, teamStrength);
    const boss: Combatant = new Combatant(fighter, place, false, true, hitPoints);
    const attackCount: number = Math.max(...fighters.map(({ attacks }: Fighter) => attacks.length));

    boss.matchups = matchups;
    this.opponents = [boss];
    this.opponentDamageFactor = this.kind.opponentDamage * power;
    this.answerDamageFactor = power;
    this.bossAnswer = new BossAnswer(this.random, this.clock, this.attacks, moves, attackCount);
    this.bossForms =
      forms.length > 1 ? new BossForms(this.random, this.clock, boss, this.bossAnswer, forms) : undefined;
  }

  private isDouble(): boolean {
    const { doubleChance }: FightKind = this.kind;

    return doubleChance > 0 && this.opponents.length > 1 && this.random.drawNumber() < doubleChance;
  }

  private isStalemate(): boolean {
    return this.clock.calmRounds >= FIGHT_RULES.mostCalmRounds || this.clock.rounds >= FIGHT_RULES.mostRounds;
  }

  /** Returns whether the fight is over. */
  private fightRound(): boolean {
    this.clock.startRound();

    for (const opponent of this.opponents) {
      opponent.safeRounds = Math.max(0, opponent.safeRounds - 1);
    }

    for (const combatant of this.turnOrder.arrange(this.team, this.opponents)) {
      if (combatant.canFight()) {
        this.takeTurn(combatant);
        this.clock.addTime(FIGHT_TIMES.turn);

        if (this.isOver()) {
          return true;
        }

        this.replaceFainted();
      }
    }

    return false;
  }

  private takeTurn(combatant: Combatant): void {
    const hurt: Combatant | undefined = this.conditions.isTurnLost(combatant) ? undefined : this.attack(combatant);

    if (combatant.isAlive() && !this.isOver()) {
      this.conditions.endTurn(combatant);
    }

    if (hurt?.boss === true && !this.isOver()) {
      this.bossAnswer?.answer(hurt, this.team, this.answerDamageFactor);
    }

    this.bossForms?.endTurn();
  }

  /** Returns who has lost HP by it, if anybody. */
  private attack(attacker: Combatant): Combatant | undefined {
    const target: Combatant | undefined = this.chooseTarget(attacker);

    if (target === undefined) {
      return undefined;
    }

    const damageFactor: number = attacker.own ? OWN_DAMAGE_FACTOR : this.opponentDamageFactor;

    return this.attacks.attack(attacker, target, damageFactor) ? target : undefined;
  }

  /** An opponent attacks anybody. The player's Pokémon attack the one who loses the largest share of what it has left. */
  private chooseTarget(attacker: Combatant): Combatant | undefined {
    if (!attacker.own) {
      return drawLiving(this.team, this.random);
    }

    return this.opponents.length === 1 ? this.opponents[0] : this.chooseWeakestOpponent(attacker);
  }

  private chooseWeakestOpponent(attacker: Combatant): Combatant | undefined {
    let weakest: Combatant | undefined = undefined;
    let highestValue: number = -1;

    for (const opponent of this.opponents) {
      if (opponent.canFight()) {
        const { power, powerFactor, effect }: PreparedAttack = attacker.getAttacksOn(opponent).best;
        const aim: number = LOWEST_AIM + this.random.drawNumber() * AIM_RANGE;
        const value: number = ((power * powerFactor * effect) / opponent.hitPoints) * aim;

        if (value > highestValue) {
          weakest = opponent;
          highestValue = value;
        }
      }
    }

    return weakest;
  }

  private isOver(): boolean {
    return !isAnyoneAlive(this.opponents) || !isAnyoneAlive(this.team);
  }

  /** Whoever comes in acts from the next round on. */
  private replaceFainted(): void {
    if (this.isSomebodyWaiting() && (hasGap(this.team) || hasGap(this.opponents))) {
      this.replace();
    }
  }

  private replace(): void {
    const opponentsSent: number = sendOpponents(this.opponents, this.places);
    const ownSent: number = sendTeam(this.team, this.opponents, this.places);

    this.clock.addTime(FIGHT_TIMES.opponentSent, opponentsSent);
    this.clock.addTime(FIGHT_TIMES.ownSent, ownSent);

    // The game sends all of them in one turn.
    if (opponentsSent + ownSent > 0) {
      this.clock.addTime(FIGHT_TIMES.turn);
    }
  }

  private isSomebodyWaiting(): boolean {
    return this.team.length > this.places || this.opponents.length > this.places;
  }

  private decideStalemate(): boolean {
    switch (this.kind.stalemateRule) {
      case StalemateRule.HealthierWins:
        return this.calculateTeamHealth() > this.calculateOpponentHealth();
      case StalemateRule.Passed:
        return true;
      case StalemateRule.Lost:
        return false;
    }
  }

  /** Which part of its HP the whole team has left, from 0 to 1. */
  calculateTeamHealth(): number {
    return calculateHealth(this.team);
  }

  calculateOpponentHealth(): number {
    return calculateHealth(this.opponents);
  }
}

function isAnyoneAlive(combatants: readonly Combatant[]): boolean {
  for (const combatant of combatants) {
    if (combatant.isAlive()) {
      return true;
    }
  }

  return false;
}

/** Whether somebody who was out has fainted, so that another could take the place. */
function hasGap(combatants: readonly Combatant[]): boolean {
  for (const combatant of combatants) {
    if (combatant.fighting && !combatant.isAlive()) {
      return true;
    }
  }

  return false;
}

function calculateHealth(combatants: readonly Combatant[]): number {
  let left: number = 0;
  let whole: number = 0;

  for (const { hitPoints, highestHitPoints } of combatants) {
    left += hitPoints;
    whole += highestHitPoints;
  }

  return left / whole;
}
