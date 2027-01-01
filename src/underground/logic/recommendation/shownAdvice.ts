import type { NoTeam } from "./model/interfaces/noTeam";
import type { SlotSearch } from "./model/interfaces/slotSearch";
import type { TeamAdvice } from "./model/interfaces/teamAdvice";
import type { PopupContent } from "./model/types/popupContent";
import type { UndergroundAdvice } from "./model/types/undergroundAdvice";

// Which part of the advice stands in which place of the page.

const NO_TEAM: NoTeam = { enoughPokemon: false };

/**
 * What the popup for choosing a team shows. Nothing when it is open for no slot of the Underground, and for a slot that there is
 * nothing to say about, such as one whose theme isn't known. A search that is running only shows where nothing is known, so that a known team stays until there is a new one.
 */
export function getPopupContent(
  advice: UndergroundAdvice | undefined,
  slot: number | undefined,
  search: SlotSearch | undefined,
): PopupContent | undefined {
  if (slot === undefined) {
    return undefined;
  }

  const known: PopupContent | undefined = advice && getKnownContent(advice, slot);

  if (known !== undefined) {
    return known;
  }

  return search?.searchedSlots.includes(slot) === true ? search : undefined;
}

function getKnownContent(advice: UndergroundAdvice, slot: number): PopupContent | undefined {
  if (!advice.readable) {
    return advice;
  }

  return advice.slotsWithoutTeam.includes(slot) ? NO_TEAM : findTeamOf(slot, advice.recommended);
}

/** The team whose estimate stands in the slot. */
export function getTeamAway(advice: UndergroundAdvice | undefined, slot: number): TeamAdvice | undefined {
  return advice?.readable === true ? findTeamOf(slot, advice.away) : undefined;
}

/**
 * Leaves out the teams whose slot the page shows as free, because the player has collected them. The next team in such a slot must
 * never get their numbers, not even for the moment until its own are worked out.
 */
export function forgetCollectedTeams(advice: UndergroundAdvice, isFree: (slot: number) => boolean): UndergroundAdvice {
  if (!advice.readable) {
    return advice;
  }

  return { ...advice, away: advice.away.filter(({ slot }: TeamAdvice) => !isFree(slot)) };
}

function findTeamOf(slot: number, teams: readonly TeamAdvice[]): TeamAdvice | undefined {
  return teams.find((team: TeamAdvice) => team.slot === slot);
}
