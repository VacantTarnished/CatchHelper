import type { NoAdvice } from "../interfaces/noAdvice";
import type { NoTeam } from "../interfaces/noTeam";
import type { SlotSearch } from "../interfaces/slotSearch";
import type { TeamAdvice } from "../interfaces/teamAdvice";

/** What the popup for choosing a team shows for its slot. */
export type PopupContent = TeamAdvice | SlotSearch | NoTeam | NoAdvice;
