import { getEntryAt } from "../../../lists/entryAt";
import type { Portions } from "../../../pacing/portions";
import type { Finalist } from "./model/interfaces/finalist";
import type { FreeSlot } from "./model/interfaces/freeSlot";
import type { Plan } from "./model/types/plan";
import { SlotTrials } from "./slotTrials";

/** Mostly there are only one or two. A fourth one was never better in our trials. */
const MOST_PLANS: number = 3;

/**
 * Lets the teams of the cheapest plans really fight, because the quick look can't tell which of two nearly equal ones is better.
 * The plan whose teams get furthest is taken, all slots added up.
 */
export async function chooseBestPlan(
  cheapestFirst: readonly Plan[],
  slots: readonly FreeSlot[],
  portions: Portions,
): Promise<Plan> {
  const plans: readonly Plan[] = cheapestFirst.slice(0, MOST_PLANS);
  const trials: SlotTrials[] = slots.map(({ theme }: FreeSlot) => new SlotTrials(theme, portions));
  let best: Plan = getEntryAt(plans, 0);
  let furthest: number = -Infinity;

  for (const plan of plans) {
    let floors: number = 0;

    for (const [index, team] of plan.entries()) {
      if (!isInAll(plans, index, team)) {
        floors += await getEntryAt(trials, index).calculateMeanFall(team);
      }
    }

    if (floors > furthest) {
      best = plan;
      furthest = floors;
    }
  }

  return best;
}

/** A slot that gets the same team anyway says nothing about which plan is better. With a single plan nobody fights at all. */
function isInAll(plans: readonly Plan[], index: number, team: readonly Finalist[]): boolean {
  return plans.every((plan: Plan) => {
    const other: readonly Finalist[] = getEntryAt(plan, index);

    return other.length === team.length && other.every((member: Finalist, place: number) => member === team[place]);
  });
}
