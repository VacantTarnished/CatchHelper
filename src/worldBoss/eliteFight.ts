import type { FightSave } from "../game/save/model/interfaces/fightSave";
import { logOnce } from "../logging/logOnce";
import { openBossFight } from "../teamRow/bossFight";
import { createFightId } from "../teamRow/fightId";
import { createHighestTier, HIGHEST_TIER } from "../teamRow/highestTier";
import type { BossFight } from "../teamRow/model/interfaces/bossFight";
import type { OpenFight } from "../teamRow/model/interfaces/openFight";
import { readBossId } from "../teamRow/popupBoss";
import type { BossTask } from "../teams/model/interfaces/bossTask";
import type { EliteChoice } from "./model/interfaces/eliteChoice";
import { readTypes } from "./typeBadges";
import { findWeeklyStrength } from "./weeklyStrength";

/**
 * The way through the event, with a step for the capture, the second shield, each tier and the shiny one. The button for the fight has the
 * tier too, but not while a fight is running.
 */
const STEPS_SELECTOR: string = ".wb-way > .lz-st";
const CURRENT_STEP_CLASS: string = "cur";
const STEPS_BEFORE_TIERS: number = 2;
const STEP_COUNT: number = STEPS_BEFORE_TIERS + HIGHEST_TIER + 1;
/** Beside the name of the boss, a badge for each type that it takes during the fight. */
const TYPES_SELECTOR: string = ".evt-meta";
/** One for each form that the boss takes. */
const TYPE_COUNT: number = 3;

/** The popup is open for the world boss as an Elite, in one of the tiers I to V or as the shiny one behind them. */
export function openEliteFight(event: Element, head: Element): OpenFight | undefined {
  const choice: EliteChoice | undefined = readChoice(event, head);

  if (choice === undefined) {
    logOnce("The game shows the Elite of the world boss in another way, so there is no team for it.");

    return undefined;
  }

  const loadTaskOf: (fight: EliteChoice) => BossFight["loadTask"] =
    (fight: EliteChoice) =>
    async (save: FightSave): Promise<BossTask | undefined> => {
      const { createEliteTask }: typeof import("./logic/eliteTask") = await import("./logic/eliteTask");

      return createEliteTask(fight, save);
    };

  return openBossFight({
    id: createFightId("worldBossElite", choice),
    loadTask: loadTaskOf(choice),
    highestTier: createHighestTier(choice, loadTaskOf),
    speedCounts: choice.shiny,
    isStrengthKnown: (save: FightSave) => findWeeklyStrength(save, choice.types) !== undefined,
    unknownFight: `The game's data doesn't know the world boss ${choice.bossId} with the types ${choice.types.join()} as an Elite, so there is no team for it.`,
  });
}

/** Nothing when the game has changed how it shows the fight. */
function readChoice(event: Element, head: Element): EliteChoice | undefined {
  const bossId: number | undefined = readBossId(head);
  const types: readonly string[] = readTypes(head, TYPES_SELECTOR);
  const step: number = findCurrentStep(event);

  if (bossId === undefined || new Set(types).size !== TYPE_COUNT || step < STEPS_BEFORE_TIERS) {
    return undefined;
  }

  const tier: number = step - STEPS_BEFORE_TIERS + 1;

  return { bossId, types, tier: Math.min(tier, HIGHEST_TIER), shiny: tier > HIGHEST_TIER };
}

/** The place of the step that the player is at, or -1 when the way is another one than we know. */
function findCurrentStep(event: Element): number {
  const steps: Element[] = [...event.querySelectorAll(STEPS_SELECTOR)];

  return steps.length === STEP_COUNT
    ? steps.findIndex(({ classList }: Element) => classList.contains(CURRENT_STEP_CLASS))
    : -1;
}
