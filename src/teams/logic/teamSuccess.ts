import type { FightOutcome } from "../../bossFights/model/interfaces/fightOutcome";
import type { FightRunner } from "../../bossFights/model/interfaces/fightRunner";
import type { OwnedPokemon } from "../../game/save/model/interfaces/ownedPokemon";
import { getEntryAt } from "../../lists/entryAt";
import { describeSwitches } from "../../switches/switchedMoves";
import type { BossTask } from "../model/interfaces/bossTask";
import { SEED_OF_SWITCHING } from "../seeds";

/** The difference between two teams is then off by 2 percentage points at most, in 19 of 20 cases. */
const FIGHTS: number = 5000;
/** Enough where one team does much better or much worse than the other. */
const FIGHTS_OF_FIRST_LOOK: number = 1000;
/** So many standard deviations the first look has to be away from the limit, or all fights are fought. */
const SAFE_DEVIATIONS: number = 3;
/** How much more often, of 100 fights, a team has to win for its switches to be worth the clicks. The lead developer chose it. */
const LOWEST_GAIN_PERCENT: number = 3;
/** How much less often, of 100 fights, a team may win that is about as good as another. */
const HIGHEST_LOSS_PERCENT: number = 0.5;
const FULL_PERCENT: number = 100;
/** Of the wins of another team. In 36 searches that ended with one who only gives conditions, the first look at such a one saw at least 92 %. */
const FAR_WORSE_PERCENT: number = 80;

/** How often teams win, in fights that no search has chosen them by. Each team fights them only once. */
export class TeamSuccess {
  /** For each team whether it won, fight by fight. */
  private readonly results: Map<string, boolean[]> = new Map();

  constructor(
    private readonly task: BossTask,
    private readonly fights: FightRunner,
  ) {}

  /** Whether the one wins so much more often than the other that the player should switch attacks for it. */
  async isWorthSwitching(team: readonly OwnedPokemon[], without: readonly OwnedPokemon[]): Promise<boolean> {
    const [firstWins, firstWinsWithout]: [number, number] = await this.countWinsOfTwo(
      team,
      without,
      FIGHTS_OF_FIRST_LOOK,
    );

    if (isClear(firstWins, firstWinsWithout, FIGHTS_OF_FIRST_LOOK)) {
      return isGainEnough(firstWins, firstWinsWithout, FIGHTS_OF_FIRST_LOOK);
    }

    const [wins, winsWithout]: [number, number] = await this.countWinsOfTwo(team, without, FIGHTS);

    return isGainEnough(wins, winsWithout, FIGHTS);
  }

  /** Whether a team wins so often that no other could be worth it. */
  async leavesNothingToGain(team: readonly OwnedPokemon[]): Promise<boolean> {
    const firstWins: number = await this.countWins(team, FIGHTS_OF_FIRST_LOOK);

    if (isClear(FIGHTS_OF_FIRST_LOOK, firstWins, FIGHTS_OF_FIRST_LOOK)) {
      return !isGainEnough(FIGHTS_OF_FIRST_LOOK, firstWins, FIGHTS_OF_FIRST_LOOK);
    }

    return !isGainEnough(FIGHTS, await this.countWins(team, FIGHTS), FIGHTS);
  }

  /** Whether the one wins so much less often at the first look that it isn't worth making it better. So is one that never wins. */
  async looksFarWorse(team: readonly OwnedPokemon[], other: readonly OwnedPokemon[]): Promise<boolean> {
    const [wins, otherWins]: [number, number] = await this.countWinsOfTwo(team, other, FIGHTS_OF_FIRST_LOOK);

    return wins * FULL_PERCENT <= otherWins * FAR_WORSE_PERCENT;
  }

  /** Whether the one wins so nearly as often as the other that no search is worth the time. */
  async isAboutAsGood(team: readonly OwnedPokemon[], other: readonly OwnedPokemon[]): Promise<boolean> {
    const [wins, otherWins]: [number, number] = await this.countWinsOfTwo(team, other, FIGHTS);

    return (otherWins - wins) * FULL_PERCENT <= HIGHEST_LOSS_PERCENT * FIGHTS;
  }

  /** The one that wins more often, and the first of two that win equally often. */
  async chooseBetter(team: readonly OwnedPokemon[], other: readonly OwnedPokemon[]): Promise<readonly OwnedPokemon[]> {
    const [wins, otherWins]: [number, number] = await this.countWinsOfTwo(team, other, FIGHTS);

    return otherWins > wins ? other : team;
  }

  /** The best of several by the first look. */
  async findPromising(teams: readonly (readonly OwnedPokemon[])[]): Promise<readonly OwnedPokemon[]> {
    const wins: number[] = await this.countWinsOfAll(teams, FIGHTS_OF_FIRST_LOOK);

    return getEntryAt(teams, wins.indexOf(Math.max(...wins)));
  }

  private async countWins(team: readonly OwnedPokemon[], fights: number): Promise<number> {
    return getEntryAt(await this.countWinsOfAll([team], fights), 0);
  }

  private async countWinsOfTwo(
    team: readonly OwnedPokemon[],
    other: readonly OwnedPokemon[],
    fights: number,
  ): Promise<[number, number]> {
    const wins: number[] = await this.countWinsOfAll([team, other], fights);

    return [getEntryAt(wins, 0), getEntryAt(wins, 1)];
  }

  /** In the first so many fights of each team, whatever else it has fought. */
  private async countWinsOfAll(teams: readonly (readonly OwnedPokemon[])[], fights: number): Promise<number[]> {
    await this.letFight(teams, fights);

    return teams.map(
      (team: readonly OwnedPokemon[]) => this.getResults(getKey(team)).slice(0, fights).filter(Boolean).length,
    );
  }

  private async letFight(teams: readonly (readonly OwnedPokemon[])[], fights: number): Promise<void> {
    const unfinished: [string, readonly OwnedPokemon[]][] = [
      ...new Map(teams.map((team: readonly OwnedPokemon[]) => [getKey(team), team])),
    ].filter(([key]: [string, readonly OwnedPokemon[]]) => this.getResults(key).length < fights);
    const outcomes: FightOutcome[][] = await this.fights.run(
      unfinished.map(([key, team]: [string, readonly OwnedPokemon[]]) => ({
        setup: this.task,
        team,
        seed: SEED_OF_SWITCHING,
        from: this.getResults(key).length,
        to: fights,
      })),
    );

    for (const [place, [key]] of unfinished.entries()) {
      this.getResults(key).push(...getEntryAt(outcomes, place).map(({ won }: FightOutcome) => won));
    }
  }

  private getResults(key: string): boolean[] {
    const results: boolean[] = this.results.get(key) ?? [];
    this.results.set(key, results);

    return results;
  }
}

function getKey(team: readonly OwnedPokemon[]): string {
  return team.map(describeSwitches).sort().join(", ");
}

/** In whole fights, because a share such as 0.53 - 0.5 isn't exactly 0.03 for the computer. */
export function isGainEnough(wins: number, winsWithout: number, fights: number): boolean {
  return (wins - winsWithout) * FULL_PERCENT >= LOWEST_GAIN_PERCENT * fights;
}

/** Whether luck can hardly be the reason that so many fights say so. */
function isClear(wins: number, winsWithout: number, fights: number): boolean {
  const lowestGain: number = (LOWEST_GAIN_PERCENT * fights) / FULL_PERCENT;
  const deviation: number = Math.sqrt(calculateVariance(wins, fights) + calculateVariance(winsWithout, fights));

  return Math.abs(wins - winsWithout - lowestGain) > SAFE_DEVIATIONS * deviation;
}

function calculateVariance(wins: number, fights: number): number {
  return (wins * (fights - wins)) / fights;
}
