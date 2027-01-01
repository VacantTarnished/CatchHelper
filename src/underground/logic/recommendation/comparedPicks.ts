import { FIRST_FLOOR } from "../../../game/data/gameData";
import type { OwnedPokemon } from "../../../game/save/model/interfaces/ownedPokemon";
import { logOnce } from "../../../logging/logOnce";
import { compareTeam } from "../../../picks/comparedTeam";
import { PickState } from "../../../picks/model/enums/pickState";
import type { ComparedPicks } from "./model/interfaces/comparedPicks";
import type { TeamAdvice } from "./model/interfaces/teamAdvice";

/** Compares the recommendation with what the player has chosen so far. Nothing when it isn't known who is picked. */
export function comparePicks(
  { team, floors }: TeamAdvice,
  pickedUids: readonly string[] | undefined,
  owned: readonly OwnedPokemon[],
  chosenFloor: number | undefined,
): ComparedPicks | undefined {
  if (pickedUids === undefined) {
    return undefined;
  }

  return { members: compareTeam(team, pickedUids, owned), start: compareStart(floors.start, chosenFloor) };
}

/** Nothing when the game offers no choice although a higher floor is recommended, because one of the two is wrong then. */
function compareStart(recommended: number, chosen: number | undefined): PickState | undefined {
  if (chosen === undefined && recommended !== FIRST_FLOOR) {
    logOnce("The game's popup has no menu for the floor to start on, although a higher one is recommended.");

    return undefined;
  }

  return getStartOfRun(chosen) === recommended ? PickState.Followed : PickState.Missing;
}

/**
 * The game offers no choice as long as every run starts on the first floor. A menu that the game has renamed looks the same. That is
 * accepted, because it only matters when the first floor is recommended, and shows as soon as a higher one is.
 */
function getStartOfRun(chosen: number | undefined): number {
  return chosen ?? FIRST_FLOOR;
}
