import { toFallRange } from "../../estimates/fallRange";
import { EstimateKind } from "../../estimates/model/enums/estimateKind";
import type { FallEstimate } from "../../estimates/model/interfaces/fallEstimate";
import type { FallChances } from "../../estimates/model/types/fallChances";
import { SEEDS_OF_ESTIMATE } from "../../estimates/seeds";
import { CANDY_FACTORY_FIGHT } from "../../fights/fightKinds";
import { createTeamMember } from "../../fights/fighters";
import type { Fighter } from "../../fights/model/interfaces/fighter";
import { describeUnknownType, findCandyOpponents } from "../../game/data/bosses/candyFactory";
import type { OwnedPokemon } from "../../game/save/model/interfaces/ownedPokemon";
import type { Portions } from "../../pacing/portions";
import type { CandyRuns } from "./candyRuns";
import { createCandyRuns } from "./startFloor";

/** With 20 times as many, one end of the range moved for 2 of 24 teams in our trials, by one and by three floors. */
const RUNS: number = 1000;

/** Between which floors this team falls on a day of the type, on average over all days that could be. */
export async function estimateCandyFloors(
  type: string,
  team: readonly OwnedPokemon[],
  portions: Portions,
): Promise<FallEstimate> {
  const ids: readonly number[] | undefined = findCandyOpponents(type);

  if (ids === undefined) {
    throw new Error(describeUnknownType(type));
  }

  const fighters: Fighter[] = team.map((pokemon: OwnedPokemon) => createTeamMember(pokemon, CANDY_FACTORY_FIGHT));
  const runs: CandyRuns = await createCandyRuns(ids, SEEDS_OF_ESTIMATE, fighters, portions);
  runs.bringTeam(fighters);

  const falls: number[] = [];

  for (let run: number = 0; run < RUNS; run++) {
    falls.push(await runs.findFall(run, portions));
  }

  return { kind: EstimateKind.Falls, ...toFallRange(toChances(falls)) };
}

function toChances(falls: readonly number[]): FallChances {
  const chances: FallChances = new Float64Array(Math.max(...falls) + 1);

  for (const floor of falls) {
    chances[floor] = (chances[floor] ?? 0) + 1 / falls.length;
  }

  return chances;
}
