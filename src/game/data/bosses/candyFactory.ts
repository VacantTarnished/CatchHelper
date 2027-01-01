import data from "../../generated/gameData.json";
import type { CandyFactory } from "./model/interfaces/candyFactory";

export const CANDY_FACTORY: CandyFactory = data.bosses.candyFactory;

/** The type comes from the page, so it can be any text. */
const OPPONENTS: ReadonlyMap<string, readonly number[]> = new Map(Object.entries(CANDY_FACTORY.opponents));

/** Everyone who can be met on a day of this type. Nothing for a type that the data doesn't have. */
export function findCandyOpponents(type: string): readonly number[] | undefined {
  return OPPONENTS.get(type);
}

/** For the console, when `findCandyOpponents` has nothing. */
export function describeUnknownType(type: string): string {
  return `The game's data doesn't know the opponents of the Candy Factory on a day of the type "${type}".`;
}
