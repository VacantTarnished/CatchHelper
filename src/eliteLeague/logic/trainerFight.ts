import { Fight } from "../../fights/fight";
import { createLeagueFight } from "../../fights/fightKinds";
import { createOpponent } from "../../fights/fighters";
import type { Fighter } from "../../fights/model/interfaces/fighter";
import type { FightKind } from "../../fights/model/interfaces/fightKind";
import type { LeagueTrainer } from "../../game/data/bosses/model/interfaces/leagueTrainer";
import { RULES } from "../../game/data/gameData";
import type { WaitingTime } from "../../game/data/model/interfaces/waitingTime";
import { getEntryAt } from "../../lists/entryAt";

/** The fight against one trainer of the league, to which a team always comes healthy. */
export class TrainerFight {
  /** One for the day and one for the night where the trainer changes the team. */
  readonly teams: readonly (readonly Fighter[])[];
  private readonly fight: Fight;

  constructor({ power, teams }: LeagueTrainer, tier: number, seed: number) {
    const kind: FightKind = createLeagueFight({ tier, power, members: getEntryAt(teams, 0).length });

    this.fight = new Fight(kind, seed);
    this.teams = teams.map((ids: readonly number[]) =>
      ids.map((id: number) => createOpponent({ id, level: RULES.maxLevel, rank: tier }, kind)),
    );
  }

  /** How long the game shows such a fight as the last one was. */
  get time(): WaitingTime {
    return this.fight.time;
  }

  bringTeam(team: readonly Fighter[]): void {
    this.fight.bringTeam(team);
  }

  /** Fights once, at day and at night in turn, and returns whether the team wins. */
  fightOnce(place: number): boolean {
    this.fight.startAnew();

    return this.fight.fightAgainst(getEntryAt(this.teams, place % this.teams.length));
  }

  /** From 0 to 1, how much of the trainer the team got through in the last fight. */
  calculateProgress(): number {
    return 1 - this.fight.calculateOpponentHealth();
  }

  calculateTeamHealth(): number {
    return this.fight.calculateTeamHealth();
  }
}
