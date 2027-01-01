import { estimateWins } from "../../estimates/attempts";
import type { Attempt } from "../../estimates/model/interfaces/attempt";
import type { WinEstimate } from "../../estimates/model/interfaces/winEstimate";
import { getSeedOfFightInRow } from "../../estimates/seeds";
import { calculateSeconds, getPace } from "../../fights/waitingTimes";
import { createTeamMember } from "../../fights/fighters";
import type { Fighter } from "../../fights/model/interfaces/fighter";
import type { FightKind } from "../../fights/model/interfaces/fightKind";
import type { EliteLeague } from "../../game/data/bosses/model/interfaces/eliteLeague";
import type { LeagueTrainer } from "../../game/data/bosses/model/interfaces/leagueTrainer";
import { FIGHT_TIMES } from "../../game/data/gameData";
import type { WaitingTime } from "../../game/data/model/interfaces/waitingTime";
import type { OwnedPokemon } from "../../game/save/model/interfaces/ownedPokemon";
import type { FightSave } from "../../game/save/model/interfaces/fightSave";
import type { Portions } from "../../pacing/portions";
import type { LeagueChoice } from "../model/interfaces/leagueChoice";
import { createKindOfOwnPokemon, describeUnknownLeague, findLeague } from "./leagueTeam";
import { TrainerFight } from "./trainerFight";

/** One is up to six fights. The chance is then off by 2 percentage points at most, in 19 of 20 cases. */
const ATTEMPTS: number = 2500;

/** How often this team beats all trainers of the league in a row, and how long that takes with the rests in between. */
export async function estimateLeague(
  choice: LeagueChoice,
  { speed }: FightSave,
  team: readonly OwnedPokemon[],
  portions: Portions,
): Promise<WinEstimate> {
  const league: EliteLeague | undefined = findLeague(choice);

  if (league === undefined) {
    throw new Error(describeUnknownLeague(choice));
  }

  const trainers: readonly TrainerFight[] = createFights(team, league, choice.tier);
  const pace: number = getPace(speed);

  return estimateWins((place: number) => passLeague(trainers, place, pace), ATTEMPTS, portions);
}

function createFights(team: readonly OwnedPokemon[], { trainers }: EliteLeague, tier: number): TrainerFight[] {
  const kind: FightKind = createKindOfOwnPokemon(tier);
  const fighters: Fighter[] = team.map((pokemon: OwnedPokemon) => createTeamMember(pokemon, kind));

  return trainers.map((trainer: LeagueTrainer, place: number) => {
    const fight: TrainerFight = new TrainerFight(trainer, tier, getSeedOfFightInRow(place));
    fight.bringTeam(fighters);

    return fight;
  });
}

/** `place` lets it be day and night in turn. */
function passLeague(trainers: readonly TrainerFight[], place: number, pace: number): Attempt {
  const { rest, trainerStart, trainerEnd }: typeof FIGHT_TIMES = FIGHT_TIMES;
  const times: WaitingTime[] = [];

  for (const trainer of trainers) {
    const won: boolean = trainer.fightOnce(place);
    times.push(rest, trainerStart, trainer.time);

    if (!won) {
      return { won, seconds: calculateSeconds(times, pace) };
    }

    times.push(trainerEnd);
  }

  return { won: true, seconds: calculateSeconds(times, pace) };
}
