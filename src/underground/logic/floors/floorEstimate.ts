import { toFallRange } from "../../../estimates/fallRange";
import type { FallChances } from "../../../estimates/model/types/fallChances";
import { createTeamMember } from "../../../fights/fighters";
import { UNDERGROUND_FIGHT } from "../../../fights/fightKinds";
import type { Fighter } from "../../../fights/model/interfaces/fighter";
import type { OwnPokemon } from "../../../fights/model/interfaces/ownPokemon";
import type { Theme } from "../../../game/data/model/interfaces/theme";
import { getEntryAt } from "../../../lists/entryAt";
import type { Portions } from "../../../pacing/portions";
import { Falls } from "./falls";
import { calculateLootOfRun } from "./loot";
import type { FloorEstimate } from "./model/interfaces/floorEstimate";
import type { StartOption } from "./model/interfaces/startOption";

const FULL_PERCENT: number = 100;

/**
 * The floors to choose from are sorted, and the first one is always open to the player. `highestLootLossPercent` is how much of the average loot
 * the recommended start may cost, compared with the best one: a later start is a shorter run.
 */
export async function estimateFloors(
  theme: Theme,
  team: readonly OwnPokemon[],
  startFloors: readonly number[],
  highestLootLossPercent: number,
  portions: Portions,
): Promise<FloorEstimate> {
  return toEstimate(chooseStart(await compareStarts(theme, team, startFloors, portions), highestLootLossPercent));
}

async function compareStarts(
  theme: Theme,
  team: readonly OwnPokemon[],
  startFloors: readonly number[],
  portions: Portions,
): Promise<StartOption[]> {
  const fighters: Fighter[] = team.map((member: OwnPokemon) => createTeamMember(member, UNDERGROUND_FIGHT));
  const falls: Falls = new Falls(theme, fighters, portions);
  const options: StartOption[] = [];

  for (const start of startFloors) {
    const chances: FallChances = await falls.calculateChances(start);
    options.push({ start, falls: chances, loot: calculateAverageLoot(start, chances) });
  }

  return options;
}

/** In shards. A team that falls on a floor has cleared the one before. */
function calculateAverageLoot(start: number, falls: FallChances): number {
  return falls.reduce(
    (sum: number, chance: number, floor: number) =>
      chance > 0 ? sum + chance * calculateLootOfRun(start, floor - 1) : sum,
    0,
  );
}

/** The latest start that costs no more loot than that, so 100 % give the latest of all. A team that never clears a floor gets the first one. */
export function chooseStart(options: readonly StartOption[], highestLootLossPercent: number): StartOption {
  const mostLoot: number = Math.max(...options.map(({ loot }: StartOption) => loot));
  const enoughLoot: number = (1 - highestLootLossPercent / FULL_PERCENT) * mostLoot;
  const latest: StartOption | undefined = options.findLast(({ loot }: StartOption) => loot >= enoughLoot);

  return mostLoot > 0 && latest !== undefined ? latest : getEntryAt(options, 0);
}

function toEstimate({ start, falls }: StartOption): FloorEstimate {
  return { start, ...toFallRange(falls) };
}

/**
 * For a team that has left, and started on the last of these floors. The lower ones are only there so that the range is exactly
 * the recommended one: all runs of a team take their random numbers from the same row, one after the other.
 */
export async function estimateFloorsOfSentTeam(
  theme: Theme,
  team: readonly OwnPokemon[],
  startFloors: readonly number[],
  portions: Portions,
): Promise<FloorEstimate> {
  const options: StartOption[] = await compareStarts(theme, team, startFloors, portions);

  return toEstimate(getEntryAt(options, options.length - 1));
}
