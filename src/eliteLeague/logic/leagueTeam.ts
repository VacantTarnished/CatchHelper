import { getFreePokemon } from "../../availability/freePokemon";
import { createLeagueFight } from "../../fights/fightKinds";
import type { Fighter } from "../../fights/model/interfaces/fighter";
import type { FightKind } from "../../fights/model/interfaces/fightKind";
import { findEliteLeague } from "../../game/data/bosses/eliteLeagues";
import type { EliteLeague } from "../../game/data/bosses/model/interfaces/eliteLeague";
import type { LeagueTrainer } from "../../game/data/bosses/model/interfaces/leagueTrainer";
import { FIGHT_RULES, RULES } from "../../game/data/gameData";
import type { OwnedPokemon } from "../../game/save/model/interfaces/ownedPokemon";
import type { FightSave } from "../../game/save/model/interfaces/fightSave";
import { logOnce } from "../../logging/logOnce";
import type { Portions } from "../../pacing/portions";
import { findChallengeTeam } from "../../teams/challengeTeam";
import { ChallengeTries } from "../../teams/challengeTries";
import type { ChallengeTask } from "../../teams/model/interfaces/challengeTask";
import type { SearchEffort } from "../../teams/model/interfaces/searchEffort";
import { SEEDS_OF_SEARCH } from "../../teams/seeds";
import { ELITE_RULES } from "../../teams/teamRules";
import type { LeagueChoice } from "../model/interfaces/leagueChoice";
import { LeagueRun } from "./leagueRun";
import { TrainerFight } from "./trainerFight";
import { sortHardestFirst } from "./trainerOrder";

const USUAL_POWER: number = 1;
/** One try is up to six fights, so there are fewer than against a boss. */
const EFFORT: SearchEffort = {
  mostAttackers: 40,
  mostSupporters: 40,
  triesOfNewcomer: 5,
  mostChoices: 40,
  triesOfChange: 3,
  mostSteps: 6,
  rounds: [
    { teams: 60, tries: 12 },
    { teams: 20, tries: 50 },
  ],
  lastRounds: [
    { teams: 8, tries: 180 },
    { teams: 4, tries: 600 },
  ],
};

/**
 * The team that most often beats all trainers of a league.
 * Empty when there is nobody to send, or when the game's data doesn't know the league.
 */
export async function findLeagueTeam(
  choice: LeagueChoice,
  save: FightSave,
  portions: Portions,
  onSearch?: () => void,
): Promise<OwnedPokemon[]> {
  const league: EliteLeague | undefined = findLeague(choice);

  if (league === undefined) {
    logOnce(describeUnknownLeague(choice));

    return [];
  }

  return findChallengeTeam(createLeagueTask(league, choice.tier, save, portions), EFFORT, portions, onSearch);
}

/** Nothing when the game's data doesn't know it, or not with this tier. */
export function findLeague({ region, tier }: LeagueChoice): EliteLeague | undefined {
  return tier > RULES.maxRank ? undefined : findEliteLeague(region);
}

/** For the console, when `findLeague` has nothing. */
export function describeUnknownLeague({ region, tier }: LeagueChoice): string {
  return `The game's data doesn't know the Elite tier ${tier} of the league in ${region}.`;
}

function createLeagueTask(
  { region, trainers }: EliteLeague,
  tier: number,
  save: FightSave,
  portions: Portions,
): ChallengeTask {
  const fights: TrainerFight[] = trainers.map(
    (trainer: LeagueTrainer) => new TrainerFight(trainer, tier, SEEDS_OF_SEARCH.fights),
  );

  return {
    pokemon: getFreePokemon(save, region),
    kind: createKindOfOwnPokemon(tier),
    opponents: fights.flatMap(({ teams }: TrainerFight) => teams.flat()),
    createTries: async (firstTeam: readonly Fighter[]) =>
      new ChallengeTries(new LeagueRun(await sortHardestFirst(fights, firstTeam, portions)), portions),
    rules: ELITE_RULES,
    // Nobody is in the way of the others, so a smaller team is never better.
    fewest: FIGHT_RULES.teamSize,
    most: FIGHT_RULES.teamSize,
  };
}

/** How the player's Pokémon fight is the same against every trainer. */
export function createKindOfOwnPokemon(tier: number): FightKind {
  return createLeagueFight({ tier, power: USUAL_POWER, members: FIGHT_RULES.teamSize });
}
