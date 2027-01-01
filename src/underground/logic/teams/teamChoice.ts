import type { Portions } from "../../../pacing/portions";
import { generateCombinations } from "../lists/combinations";
import { findMostFullTeams } from "./fullTeams";
import type { Finalist } from "./model/interfaces/finalist";
import type { Plan } from "./model/types/plan";
import type { SlotWeights } from "./model/types/slotWeights";
import type { Team } from "./team";
import { buildTeams } from "./teamSearch";

/** Plans that cost the same up to here differ in nothing but rounding errors and equal copies. */
const DECIMALS_OF_COST: number = 9;

/**
 * Finds good ways to give all slots a team, the one that costs least by the quick look first. A Pokémon is in one team at
 * most, and a team never holds two that the game doesn't let in together. Only a full team can leave, so there are no others,
 * and as many of them as possible. A slot stays empty when there are too few Pokémon, or fewer expeditions than slots. There
 * is always one plan at least, also when all its slots are empty.
 */
export async function findPlans(
  finalists: readonly Finalist[],
  slots: SlotWeights,
  teamLimit: number,
  portions: Portions,
): Promise<Plan[]> {
  const start: Finalist[][] = await findMostFullTeams(finalists, Math.min(slots.length, teamLimit), portions);

  if (start.length === 0) {
    return [toPlan([], slots)];
  }

  const choices: Team[][] = await findChoices(finalists, slots, start, portions);

  return choices.map((teams: Team[]) => toPlan(teams, slots));
}

/**
 * Tries each choice of slots for so many teams, and for each lets every slot choose first once, because one start alone too
 * often leads to teams that no small change makes better.
 */
async function findChoices(
  finalists: readonly Finalist[],
  weights: SlotWeights,
  start: readonly Finalist[][],
  portions: Portions,
): Promise<Team[][]> {
  const byCost: Map<string, Team[]> = new Map();
  const orders: number[][] = [...generateCombinations([...weights.keys()], start.length)].flatMap(getRotations);

  for (const slotIndices of orders) {
    const teams: Team[] = await buildTeams(slotIndices, weights, finalists, start, portions);
    const cost: string = calculateTotalCost(teams).toFixed(DECIMALS_OF_COST);

    // Of two that cost the same the first one stays.
    if (!byCost.has(cost)) {
      byCost.set(cost, teams);
    }
  }

  return [...byCost.values()].sort((one: Team[], other: Team[]) => calculateTotalCost(one) - calculateTotalCost(other));
}

/** The same order once for each entry, with that entry first. */
function getRotations<Entry>(entries: readonly Entry[]): Entry[][] {
  return entries.map((_: Entry, index: number) => [...entries.slice(index), ...entries.slice(0, index)]);
}

function calculateTotalCost(teams: readonly Team[]): number {
  return teams.reduce((sum: number, { logCost }: Team) => sum + logCost, 0);
}

function toPlan(teams: readonly Team[], slots: SlotWeights): Plan {
  return slots.map((_: Float64Array, index: number) => {
    const team: Team | undefined = teams.find(({ slotIndex }: Team) => slotIndex === index);

    return team === undefined ? [] : team.getStrongestFirst();
  });
}
