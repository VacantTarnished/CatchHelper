import { getFreePokemon } from "../../availability/freePokemon";
import { CANDY_FACTORY_FIGHT } from "../../fights/fightKinds";
import { createOpponent } from "../../fights/fighters";
import type { Fighter } from "../../fights/model/interfaces/fighter";
import { describeUnknownType, findCandyOpponents } from "../../game/data/bosses/candyFactory";
import { FIGHT_RULES } from "../../game/data/gameData";
import { RegionId } from "../../game/data/model/enums/regionId";
import type { OwnedPokemon } from "../../game/save/model/interfaces/ownedPokemon";
import type { FightSave } from "../../game/save/model/interfaces/fightSave";
import { logOnce } from "../../logging/logOnce";
import type { Portions } from "../../pacing/portions";
import { findChallengeTeam } from "../../teams/challengeTeam";
import { ChallengeTries } from "../../teams/challengeTries";
import type { ChallengeTask } from "../../teams/model/interfaces/challengeTask";
import type { SearchEffort } from "../../teams/model/interfaces/searchEffort";
import { SEEDS_OF_SEARCH } from "../../teams/seeds";
import { USUAL_RULES } from "../../teams/teamRules";
import { calculateFloorStrength, getFirstFloorOfHighestLevel } from "./floorStrength";
import { createCandyRuns } from "./startFloor";

/** Comparing a large collection with more of them takes longer than the search itself. */
const MOST_AT_FIRST_SIGHT: number = 20;
/** One try is a run of long fights, so there are few of them. A much longer search found hardly better teams in our trials. */
const EFFORT: SearchEffort = {
  mostAttackers: 18,
  mostSupporters: 8,
  triesOfNewcomer: 3,
  mostChoices: 15,
  triesOfChange: 1,
  mostSteps: 2,
  rounds: [
    { teams: 40, tries: 5 },
    { teams: 12, tries: 25 },
  ],
  lastRounds: [{ teams: 5, tries: 100 }],
};

/**
 * The team that gets furthest on average on a day of this type.
 * Empty when there is nobody to send, or when the game's data doesn't know the type.
 */
export async function findCandyTeam(
  type: string,
  save: FightSave,
  portions: Portions,
  onSearch?: () => void,
): Promise<OwnedPokemon[]> {
  const task: ChallengeTask | undefined = createCandyTask(type, save, portions);

  if (task === undefined) {
    logOnce(describeUnknownType(type));

    return [];
  }

  return findChallengeTeam(task, EFFORT, portions, onSearch);
}

function createCandyTask(type: string, save: FightSave, portions: Portions): ChallengeTask | undefined {
  const ids: readonly number[] | undefined = findCandyOpponents(type);

  if (ids === undefined) {
    return undefined;
  }

  return {
    // The factory is in Hoenn. Who can't fight there while two regions are linked can't go to the factory either.
    pokemon: getFreePokemon(save, RegionId.Hoenn),
    kind: CANDY_FACTORY_FIGHT,
    opponents: createOpponentsAtFirstSight(ids),
    createTries: async (firstTeam: readonly Fighter[]) =>
      new ChallengeTries(await createCandyRuns(ids, SEEDS_OF_SEARCH, firstTeam, portions), portions),
    rules: USUAL_RULES,
    // Nobody is in the way of the others, so a smaller team is never better.
    fewest: FIGHT_RULES.teamSize,
    most: FIGHT_RULES.teamSize,
  };
}

/** On a floor that is hard for most teams. Of many possible opponents only every second or third, spread over all of them. */
function createOpponentsAtFirstSight(ids: readonly number[]): Fighter[] {
  const floor: number = getFirstFloorOfHighestLevel();
  const step: number = Math.ceil(ids.length / MOST_AT_FIRST_SIGHT);
  const chosen: number[] = ids.filter((_: number, place: number) => place % step === 0);

  return chosen.map((id: number) => createOpponent({ id, ...calculateFloorStrength(floor) }, CANDY_FACTORY_FIGHT));
}
