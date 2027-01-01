import type { WorldBossWeek } from "./model/interfaces/worldBossWeek";
import type { Fields } from "./model/types/fields";
import type { JsonValue } from "./model/types/jsonValue";
import type { SavedValue } from "./model/types/savedValue";
import type { Strengths } from "./model/types/strengths";
import { toFields, toList, toTexts } from "./savedValues";

const STRENGTH_COUNT: Strengths["length"] = 4;

/**
 * Who has attacked the first shield of the weekly world boss and rests until the next day of its event.
 * Nothing when the save says it in a way that isn't understood.
 *
 * The list belongs to the week and day that stand beside it (`ed`, `day`), and only the game knows which ones are current. It empties the list
 * and saves when it draws the screen of the shield on a new day, before a team can be chosen there. So the list counts only on that screen.
 */
export function readUidsRestingFromFirstShield(worldBoss: SavedValue): Set<string> | undefined {
  return readAttackers(worldBoss);
}

/**
 * The same for its second shield, which has a list of its own with a week and day of its own: whoever has attacked the first one may still
 * attack the second. It counts only on the screen of the second shield.
 */
export function readUidsRestingFromSecondShield(worldBoss: SavedValue): Set<string> | undefined {
  const fields: Fields | undefined = toFields(worldBoss ?? {});

  return fields && readAttackers(fields["s2"]);
}

/** What the save has about a shield is missing until the player has seen it for the first time, and then nobody has attacked it. */
function readAttackers(shield: SavedValue): Set<string> | undefined {
  const fields: Fields | undefined = toFields(shield ?? {});
  const uids: Fields | undefined = fields && toFields(fields["used"] ?? {});

  return uids && new Set(Object.keys(uids));
}

/**
 * How strong it is as an Elite, which the game notes when a fight against it begins. The save has it as one list: the hit points of the shiny
 * and of the usual one, and then the power of both.
 */
export function readWorldBossWeek(worldBoss: SavedValue): WorldBossWeek | undefined {
  const fight: Fields | undefined = toFields(toFields(worldBoss)?.["fight"]);
  const types: string[] = toTexts(fight?.["types"]);
  const strengths: readonly JsonValue[] = toList(fight?.["hpx"]);

  if (types.length === 0 || !areStrengths(strengths)) {
    return undefined;
  }

  const [shinyHitPoints, hitPoints, shinyPower, power]: Strengths = strengths;

  return {
    types,
    strength: { elite: { hitPoints, power }, shiny: { hitPoints: shinyHitPoints, power: shinyPower } },
  };
}

function areStrengths(values: readonly JsonValue[]): values is Strengths {
  return values.length === STRENGTH_COUNT && values.every(isStrength);
}

function isStrength(value: JsonValue): value is number {
  return typeof value === "number" && Number.isFinite(value) && value > 0;
}
