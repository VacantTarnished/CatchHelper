import type { FightRunner } from "../../bossFights/model/interfaces/fightRunner";
import type { FightKind } from "../../fights/model/interfaces/fightKind";
import { getPace } from "../../fights/waitingTimes";
import { RULES } from "../../game/data/gameData";
import type { OwnedPokemon } from "../../game/save/model/interfaces/ownedPokemon";
import type { Portions } from "../../pacing/portions";
import type { BossTask } from "../../teams/model/interfaces/bossTask";
import type { NewcomerStart } from "../../teams/model/interfaces/newcomerStart";
import type { NewcomerTeam } from "../../teams/model/interfaces/newcomerTeam";
import { Newcomers } from "../../teams/newcomers";
import type { Improvement } from "../model/interfaces/improvement";
import { chooseBestNewcomer } from "./bestNewcomer";
import { calculateGain, isMoreThanLuck, isSure } from "./gains";
import { CAREFUL_LOOK, LAST_LOOK, USUAL_FIGHTS, USUAL_LOOK } from "./looks";
import { findLowestRank } from "./lowestRank";
import { Measurements } from "./measurements";
import { exchangeMember } from "./memberExchange";
import type { Gain } from "./model/interfaces/gain";
import type { Look } from "./model/interfaces/look";
import type { MeasuredNewcomer } from "./model/interfaces/measuredNewcomer";
import type { PlanChange } from "./model/interfaces/planChange";
import type { PlannedStep } from "./model/interfaces/plannedStep";
import type { RaisedGroup } from "./model/interfaces/raisedGroup";
import type { StepStart } from "./model/interfaces/stepStart";
import type { TeamRecord } from "./model/interfaces/teamRecord";
import { raiseAll } from "./raising";

/**
 * Improves one Pokémon after the other, each time the one who helps most beside those who are improved already. So the first of them alone is
 * worth it, and each one more makes the team better still.
 */
export class ImprovementPlan {
  private steps: readonly PlannedStep[] = [];
  private finished: boolean = false;
  /** Those who get a rank above the one of the fight. Only there once nobody has helped within it. */
  private aboveRank?: RaisedGroup;

  private constructor(
    private readonly fight: BossTask,
    /** The best one as far as the plan goes now. */
    private team: readonly OwnedPokemon[],
    private readonly newcomers: Newcomers,
    /** Those that the player could have, with no rank above the one that fully counts in the fight. */
    private readonly withinRank: RaisedGroup,
    private readonly measurements: Measurements,
    private readonly pace: number,
  ) {}

  /** `team` is the best that the player has now. */
  static async create(
    fight: BossTask,
    team: readonly OwnedPokemon[],
    speed: number,
    portions: Portions,
    fights: FightRunner,
  ): Promise<ImprovementPlan> {
    const { pokemon, kind }: BossTask = fight;
    const newcomers: Newcomers = await Newcomers.create(fight, portions, fights);
    const withinRank: RaisedGroup = {
      newcomers: await newcomers.createGroup(raiseAll(pokemon, kind)),
      highestRank: kind.highestRank,
    };
    const measurements: Measurements = new Measurements(fight, speed, fights);

    return new ImprovementPlan(fight, team, newcomers, withinRank, measurements, getPace(speed));
  }

  /** Whether nothing more makes the team any better. */
  get complete(): boolean {
    return this.finished;
  }

  /** The most helpful one first. */
  get improvements(): Improvement[] {
    return this.steps.map(({ pokemon, improved }: PlannedStep) => ({
      pokemon,
      level: improved.shownLevel,
      rank: improved.rank,
    }));
  }

  /**
   * Improves one more, or one of the earlier ones further.
   *
   * In the lower tiers of Elite the ranks above the tier count so little that they aren't worth their price, but they are better than nobody more
   * to improve. So they are only tried when nothing helps without them, and anew for each step.
   */
  async goOn(): Promise<void> {
    await this.adjustTeam();
    const start: StepStart = await this.startStep();
    let change: PlanChange | undefined = await this.findChange(start, this.withinRank);

    if (change === undefined && this.withinRank.highestRank < RULES.maxRank) {
      this.aboveRank ??= await this.createGroupAboveRank();
      change = await this.findChange(start, this.aboveRank);
    }

    if (change === undefined) {
      this.finished = true;
    } else {
      this.make(change);
    }
  }

  /**
   * What the player could have without anybody more to improve is no gain, such as by a faster team where the row shows the surest one, or by others
   * beside the one who was improved last.
   */
  private async adjustTeam(): Promise<void> {
    const { before, search }: StepStart = await this.startStep();
    const adjusted: OwnedPokemon[] = await search.adjustTeam();

    if (calculateGain(before, await this.measurements.measure(adjusted, USUAL_FIGHTS)).size > 0) {
      this.team = adjusted;
    }
  }

  private async startStep(): Promise<StepStart> {
    const before: TeamRecord = await this.measurements.measure(this.team, USUAL_FIGHTS);
    const improved: OwnedPokemon[] = this.steps.map((step: PlannedStep) => step.improved);
    const start: NewcomerStart = {
      team: this.team,
      kept: this.team.filter((member: OwnedPokemon) => improved.includes(member)),
      pace: isSure(before) ? this.pace : undefined,
    };

    return { before, search: this.newcomers.createSearch(start), hasImproved: start.kept.length > 0 };
  }

  private async findChange(start: StepStart, group: RaisedGroup): Promise<PlanChange | undefined> {
    const first: MeasuredNewcomer | undefined = await this.chooseBest(start, group, USUAL_LOOK);
    const further: PlanChange | undefined = await this.improveEarlierFurther(start.before, first, group.highestRank);

    if (further !== undefined) {
      return further;
    }

    const best: MeasuredNewcomer | undefined = first ?? (await this.lookFurther(start, group));

    return best && this.addStep(best, start.before);
  }

  private async chooseBest(
    { before, search }: StepStart,
    { newcomers }: RaisedGroup,
    { effort, rounds }: Look,
  ): Promise<MeasuredNewcomer | undefined> {
    const teams: NewcomerTeam[] = await search.findTeams(newcomers, effort);

    return chooseBestNewcomer(teams, before, this.measurements, rounds);
  }

  /**
   * Each has only the lowest rank that is enough. When the ranks above it are worth more than anybody else, it gets them from the start, because
   * nobody is named twice. Whoever was chosen within the rank of the fight gets none above it.
   */
  private async improveEarlierFurther(
    before: TeamRecord,
    best: MeasuredNewcomer | undefined,
    highestRank: number,
  ): Promise<PlanChange | undefined> {
    const lowestGain: number = best === undefined ? 0 : best.gain.size;

    for (const step of this.steps) {
      const { improved, strongest }: PlannedStep = step;

      if (improved !== strongest && strongest.rank <= highestRank && this.team.includes(improved)) {
        const team: OwnedPokemon[] = exchangeMember(this.team, improved, strongest);
        const gain: Gain = calculateGain(before, await this.measurements.measure(team, USUAL_FIGHTS));

        if (gain.size > lowestGain && isMoreThanLuck(gain)) {
          const steps: PlannedStep[] = this.steps.map((other: PlannedStep) =>
            other === step ? { ...step, improved: strongest } : other,
          );

          return { steps, team, improved: strongest };
        }
      }
    }

    return undefined;
  }

  private async lookFurther(start: StepStart, group: RaisedGroup): Promise<MeasuredNewcomer | undefined> {
    const best: MeasuredNewcomer | undefined = await this.chooseBest(start, group, CAREFUL_LOOK);

    // Without anybody to keep, the last look would be the same once more.
    return best === undefined && start.hasImproved ? this.chooseBest(start, group, LAST_LOOK) : best;
  }

  private async addStep(best: MeasuredNewcomer, before: TeamRecord): Promise<PlanChange> {
    const pokemon: OwnedPokemon | undefined = this.fight.pokemon.find(
      ({ uid }: OwnedPokemon) => uid === best.newcomer.uid,
    );

    if (pokemon === undefined) {
      throw new Error("A Pokémon to improve is none of the player's.");
    }

    const chosen: MeasuredNewcomer = (await this.tryWithinRank(best, pokemon, before)) ?? best;
    const { newcomer, members }: MeasuredNewcomer = chosen;
    const improved: OwnedPokemon = await findLowestRank(chosen, pokemon, before, this.measurements);

    return {
      steps: [...this.steps, { pokemon, improved, strongest: newcomer }],
      team: exchangeMember(members, newcomer, improved),
      improved,
    };
  }

  /**
   * The same one in the same team without a rank above the one of the fight. Nothing when that doesn't surely help. The search within the rank can
   * have missed that team, because it only tries a few.
   */
  private async tryWithinRank(
    { newcomer, members }: MeasuredNewcomer,
    pokemon: OwnedPokemon,
    before: TeamRecord,
  ): Promise<MeasuredNewcomer | undefined> {
    if (newcomer.rank <= this.withinRank.highestRank) {
      return undefined;
    }

    const teams: NewcomerTeam[] = raiseAll([pokemon], this.fight.kind).map((raised: OwnedPokemon) => ({
      newcomer: raised,
      members: exchangeMember(members, newcomer, raised),
    }));

    return chooseBestNewcomer(teams, before, this.measurements, USUAL_LOOK.rounds);
  }

  private async createGroupAboveRank(): Promise<RaisedGroup> {
    const { pokemon, kind }: BossTask = this.fight;
    const { highestLevel, highestRank }: FightKind = kind;
    const raised: OwnedPokemon[] = raiseAll(pokemon, { highestLevel, highestRank: RULES.maxRank });
    // All others were looked at within the rank already, exactly as they are here.
    const aboveRank: OwnedPokemon[] = raised.filter(({ rank }: OwnedPokemon) => rank > highestRank);

    return { newcomers: await this.newcomers.createGroup(aboveRank), highestRank: RULES.maxRank };
  }

  private make({ steps, team, improved }: PlanChange): void {
    this.steps = steps;
    this.team = team;
    this.newcomers.bringIn(improved);
  }
}
