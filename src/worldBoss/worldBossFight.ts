import type { OwnedPokemon } from "../game/save/model/interfaces/ownedPokemon";
import type { FightSave } from "../game/save/model/interfaces/fightSave";
import { logOnce } from "../logging/logOnce";
import type { Portions } from "../pacing/portions";
import { openBossFight } from "../teamRow/bossFight";
import { createFightId } from "../teamRow/fightId";
import type { OpenFight } from "../teamRow/model/interfaces/openFight";
import { readBossId } from "../teamRow/popupBoss";
import type { BossTask } from "../teams/model/interfaces/bossTask";
import { openEliteFight } from "./eliteFight";
import { readTypes } from "./typeBadges";

/** The part of the event screen with the world boss. It is only there while the player looks at it. */
const EVENT_SELECTOR: string = "#screen-raid.active #wb-root";
/** The buttons that open the popup. A screen never has both kinds. */
const SHIELD_BUTTON_SELECTOR: string = "[data-wb-pick]";
const CAPTURE_BUTTON_SELECTOR: string = "[data-wbz-team]";
/** The picture on each of the screens that have a team. */
const SHIELD_SELECTOR: string = ".wb-st:not(.toned)";
const SECOND_SHIELD_SELECTOR: string = ".wb-st.toned";
const CAPTURE_SELECTOR: string = ".wb-caphero:not(.two)";
/** What the head of the popup has for both shields. For the capture it shows the boss. */
const SHIELD_HEAD_SELECTOR: string = ".wb-leg";
/** What it has for the second shield alone: a badge for each type that does more damage to its present bar. */
const FAVORED_TYPES_SELECTOR: string = ".wb-bonus";
/** The boss as an Elite. It has the same button as the capture, but other rules. */
const ELITE_SCREEN_SELECTOR: string = ".wb-caphero.two";
/** What only its popup has: how many legendaries are in the team. */
const ELITE_HEAD_SELECTOR: string = ".evt-legends";

/** The popup is open for the weekly world boss: for an attack on one of its two shields, for the fight to catch it, or for one of its Elite. */
export function findWorldBossFight(head: Element): OpenFight | undefined {
  const event: Element | null = document.querySelector(EVENT_SELECTOR);

  if (event === null) {
    return undefined;
  }

  if (event.querySelector(ELITE_SCREEN_SELECTOR) !== null || head.querySelector(ELITE_HEAD_SELECTOR) !== null) {
    return openEliteFight(event, head);
  }

  const forShield: boolean = head.querySelector(SHIELD_HEAD_SELECTOR) !== null;
  const favorsTypes: boolean = head.querySelector(FAVORED_TYPES_SELECTOR) !== null;

  if (forShield && !favorsTypes && showsScreen(event, SHIELD_SELECTOR, SHIELD_BUTTON_SELECTOR)) {
    return openFirstShield();
  }

  if (forShield && showsScreen(event, SECOND_SHIELD_SELECTOR, SHIELD_BUTTON_SELECTOR)) {
    return openSecondShield(head);
  }

  const bossId: number | undefined = readBossId(head);

  if (showsScreen(event, CAPTURE_SELECTOR, CAPTURE_BUTTON_SELECTOR) && bossId !== undefined) {
    return openBossFight({
      id: createFightId("capture", { bossId }),
      loadTask: async (save: FightSave): Promise<BossTask | undefined> => {
        const { createCaptureTask }: typeof import("./logic/captureTask") = await import("./logic/captureTask");

        return createCaptureTask(bossId, save);
      },
      speedCounts: true,
      unknownFight: `The game's data doesn't know ${bossId} as the world boss, so there is no team for it.`,
    });
  }

  logOnce("The game's screen of the world boss has changed, so there is no team for it.");

  return undefined;
}

function showsScreen(event: Element, pictureSelector: string, buttonSelector: string): boolean {
  return event.querySelector(pictureSelector) !== null && event.querySelector(buttonSelector) !== null;
}

function openFirstShield(): OpenFight {
  return {
    id: createFightId("shield"),
    findTeam: async (save: FightSave, portions: Portions, onSearch: () => void): Promise<readonly OwnedPokemon[]> => {
      const { findShieldTeam }: typeof import("./logic/shieldTeam") = await import("./logic/shieldTeam");

      return findShieldTeam(save, portions, onSearch);
    },
  };
}

/** Without the types there is no team, because one that leaves them out would be a wrong one. */
function openSecondShield(head: Element): OpenFight | undefined {
  const types: readonly string[] = readTypes(head, FAVORED_TYPES_SELECTOR);

  if (types.length === 0) {
    logOnce(
      "The game doesn't show in a known way which types do more damage to the second shield, so there is no team.",
    );

    return undefined;
  }

  return {
    // The types change with every bar of the shield that breaks.
    id: createFightId("secondShield", { types }),
    findTeam: async (save: FightSave, portions: Portions, onSearch: () => void): Promise<readonly OwnedPokemon[]> => {
      const { findSecondShieldTeam }: typeof import("./logic/shieldTeam") = await import("./logic/shieldTeam");

      return findSecondShieldTeam(types, save, portions, onSearch);
    },
  };
}
