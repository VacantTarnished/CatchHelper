import type { BossSetup } from "../../bossFights/model/interfaces/bossSetup";
import { MOST_FIGHTS_PER_SEED } from "../../bossFights/fightsPerSeed";
import { FIGHT_RULES } from "../../game/data/gameData";
import { countFights, MOST_FIGHTS } from "../parcels";
import type { SentOrder } from "./model/interfaces/sentOrder";
import type { SentPokemon } from "./model/interfaces/sentPokemon";
import type { SentWork } from "./model/interfaces/sentWork";

/** Far more than we ever send in one message. */
const MOST_ENTRIES: number = 10_000;

/**
 * Whether a message looks like work. Every page on the game's address could send something to our frame, so a worker takes nothing for granted. What
 * is wrong deep inside of a boss only makes the fights fail.
 */
export function isSentWork(message: unknown): message is SentWork {
  return (
    isObject<SentWork>(message) &&
    isListOf(message.newSetups, isSetup) &&
    isListOf(message.newPokemon, isSentPokemon) &&
    isListOf(message.orders, isSentOrder) &&
    countFights(message.orders as readonly SentOrder[]) <= MOST_FIGHTS
  );
}

function isObject<Shape>(value: unknown): value is Partial<Record<keyof Shape, unknown>> {
  return typeof value === "object" && value !== null;
}

function isListOf(value: unknown, isEntry: (entry: unknown) => boolean): boolean {
  return Array.isArray(value) && value.length <= MOST_ENTRIES && value.every(isEntry);
}

function isSetup(value: unknown): boolean {
  return isObject<BossSetup>(value) && isObject(value.kind) && isObject(value.boss);
}

function isSentPokemon(value: unknown): boolean {
  return (
    isObject<SentPokemon>(value) &&
    [value.speciesId, value.level, value.rank].every(isWholeNumber) &&
    Number.isFinite(value.shinyBonus) &&
    typeof value.shiny === "boolean" &&
    isObject(value.taste) &&
    value.switchedOffMoves instanceof Set
  );
}

function isSentOrder(value: unknown): boolean {
  if (!isObject<SentOrder>(value)) {
    return false;
  }

  const { setup, team, seed, from, to }: Partial<Record<keyof SentOrder, unknown>> = value;

  return (
    [setup, seed, from, to].every(isWholeNumber) &&
    isListOf(team, isWholeNumber) &&
    (team as readonly number[]).length <= FIGHT_RULES.teamSize &&
    (from as number) <= (to as number) &&
    (to as number) <= MOST_FIGHTS_PER_SEED
  );
}

function isWholeNumber(value: unknown): boolean {
  return Number.isInteger(value) && (value as number) >= 0;
}
