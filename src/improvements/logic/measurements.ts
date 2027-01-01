import type { FightOutcome } from "../../bossFights/model/interfaces/fightOutcome";
import type { FightRunner } from "../../bossFights/model/interfaces/fightRunner";
import { SEEDS_OF_ESTIMATE } from "../../estimates/seeds";
import { calculateBossSeconds, getPace } from "../../fights/waitingTimes";
import type { OwnedPokemon } from "../../game/save/model/interfaces/ownedPokemon";
import { getEntryAt } from "../../lists/entryAt";
import type { BossTask } from "../../teams/model/interfaces/bossTask";
import type { TeamRecord } from "./model/interfaces/teamRecord";
import { addValue, createSample } from "./sample";

/**
 * What the boss's lost HP count beside a win. Little, so that they only tell teams apart that win equally often, or never: a tenth of its HP
 * counts as much as one more win in 100 fights.
 */
const WORTH_OF_DAMAGE: number = 0.1;

/**
 * Lets teams fight against the boss, with other seeds than those of the search, and remembers how each did.
 * A team that is measured again fights only what is missing.
 */
export class Measurements {
  private readonly teams: Map<string, TeamRecord> = new Map();
  private readonly pace: number;

  constructor(
    private readonly task: BossTask,
    speed: number,
    private readonly fights: FightRunner,
  ) {
    this.pace = getPace(speed);
  }

  /** Makes sure that the team has fought at least so often. */
  async measure(team: readonly OwnedPokemon[], count: number): Promise<TeamRecord> {
    const measured: TeamRecord = this.getTeamRecord(team);
    await this.goOn([measured], count);

    return measured;
  }

  /** The same for several teams at once. */
  async measureAll(teams: readonly (readonly OwnedPokemon[])[], count: number): Promise<TeamRecord[]> {
    const measured: TeamRecord[] = teams.map((team: readonly OwnedPokemon[]) => this.getTeamRecord(team));
    await this.goOn(measured, count);

    return measured;
  }

  /** The same for teams that were measured before. */
  async goOn(measured: readonly TeamRecord[], count: number): Promise<void> {
    // The same team can have been found in two ways.
    const unfinished: TeamRecord[] = [...new Set(measured)].filter(({ success }: TeamRecord) => success.count < count);
    const outcomes: FightOutcome[][] = await this.fights.run(
      unfinished.map(({ team, success }: TeamRecord) => ({
        setup: this.task,
        team,
        seed: SEEDS_OF_ESTIMATE.fights,
        from: success.count,
        to: count,
      })),
    );

    for (const [place, record] of unfinished.entries()) {
      for (const outcome of getEntryAt(outcomes, place)) {
        this.note(outcome, record);
      }
    }
  }

  private getTeamRecord(team: readonly OwnedPokemon[]): TeamRecord {
    const key: string = getKey(team);
    const known: TeamRecord = this.teams.get(key) ?? {
      team,
      wins: 0,
      success: createSample(),
      seconds: createSample(),
    };
    this.teams.set(key, known);

    return known;
  }

  private note({ won, bossHealth, time }: FightOutcome, record: TeamRecord): void {
    addValue(record.success, (won ? 1 : 0) + WORTH_OF_DAMAGE * (1 - bossHealth));

    if (won) {
      record.wins++;
      addValue(record.seconds, calculateBossSeconds(time, this.pace));
    }
  }
}

/** The same Pokémon can be measured with several levels and ranks, but always with the switches that it is recommended with (`src/teamRow/bossFight.ts`). */
function getKey(team: readonly OwnedPokemon[]): string {
  return team
    .map(({ uid, level, rank }: OwnedPokemon) => `${uid} ${level} ${rank}`)
    .sort()
    .join(", ");
}
