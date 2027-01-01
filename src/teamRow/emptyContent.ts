import type { OpenFight } from "./model/interfaces/openFight";
import type { RowContent } from "./model/interfaces/rowContent";

/** The row without a team: with free places while it is worked out, or with the sentence that the game can't be read. */
export function createEmptyContent({ places, findImprovements }: OpenFight, readable: boolean): RowContent {
  return { readable, places, team: [], improvable: findImprovements !== undefined };
}
