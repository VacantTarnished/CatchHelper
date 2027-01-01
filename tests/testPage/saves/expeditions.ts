import type { SavedExpedition } from "./model/interfaces/savedExpedition.ts";
import type { SavedPokemon } from "./model/interfaces/savedPokemon.ts";
import { SaveKind } from "./model/enums/saveKind.ts";

const MINUTE_MILLISECONDS: number = 60 * 1000;
const LENGTH_MILLISECONDS: number = 90 * MINUTE_MILLISECONDS;
const STEP_MILLISECONDS: number = 1000;
/** Far from every estimate, so that it would be seen if the extension showed it. */
const MADE_UP_FLOOR: number = 7;
const START_FLOOR: number = 50;
/** Where the save that shows every state has its finished and its recalled expedition. */
const FINISHED_SLOT: number = 1;
const RECALLED_SLOT: number = 2;
const UNKNOWN_SPECIES: number = 999_999;

/** An expedition as the game writes it when the player presses START. */
export function createExpedition(
  slot: number,
  theme: string,
  mons: SavedPokemon[],
  from: number,
  start: number,
): SavedExpedition {
  const steps: number = LENGTH_MILLISECONDS / STEP_MILLISECONDS;

  return {
    id: `expedition-${slot}-${start}`,
    bay: slot,
    theme,
    team: mons.map(({ uid }: SavedPokemon) => uid),
    mons,
    from,
    start,
    end: start + LENGTH_MILLISECONDS,
    res: {
      floors: MADE_UP_FLOOR,
      at: Array.from({ length: MADE_UP_FLOOR }, (_: unknown, index: number) => index),
      steps,
    },
  };
}

export function isOver({ end, recalled }: SavedExpedition, now: number): boolean {
  return recalled !== undefined || now >= end;
}

/** An expedition that is already there when the page opens. What is special about it depends on the save and on its slot. */
export function createEarlierExpedition(
  kind: SaveKind,
  slot: number,
  theme: string,
  mons: SavedPokemon[],
  now: number,
): SavedExpedition {
  const running: SavedExpedition = createExpedition(slot, theme, mons, START_FLOOR, now - MINUTE_MILLISECONDS);

  switch (kind) {
    case SaveKind.Underway:
      return { ...running, ...getStateOfUnderway(slot, now) };
    case SaveKind.Lent:
      return { ...running, mons: changeFirst(mons, { lent: { from: "friend", name: "Friend" } }) };
    case SaveKind.OddExpedition:
      return { ...running, mons: changeFirst(mons, { id: UNKNOWN_SPECIES }) };
    default:
      return running;
  }
}

function getStateOfUnderway(slot: number, now: number): Partial<SavedExpedition> {
  switch (slot) {
    case FINISHED_SLOT:
      return { start: now - 2 * LENGTH_MILLISECONDS, end: now - LENGTH_MILLISECONDS };
    case RECALLED_SLOT:
      return { recalled: now };
    default:
      return {};
  }
}

function changeFirst(mons: readonly SavedPokemon[], change: Partial<SavedPokemon>): SavedPokemon[] {
  return mons.map((pokemon: SavedPokemon, index: number) => (index === 0 ? { ...pokemon, ...change } : pokemon));
}
