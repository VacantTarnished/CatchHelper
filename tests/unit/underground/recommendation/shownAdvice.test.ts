import { describe, expect, it } from "vitest";
import type { KnownAdvice } from "../../../../src/underground/logic/recommendation/model/interfaces/knownAdvice";
import type { SlotSearch } from "../../../../src/underground/logic/recommendation/model/interfaces/slotSearch";
import type { TeamAdvice } from "../../../../src/underground/logic/recommendation/model/interfaces/teamAdvice";
import type { PopupContent } from "../../../../src/underground/logic/recommendation/model/types/popupContent";
import type { UndergroundAdvice } from "../../../../src/underground/logic/recommendation/model/types/undergroundAdvice";
import {
  forgetCollectedTeams,
  getPopupContent,
  getTeamAway,
} from "../../../../src/underground/logic/recommendation/shownAdvice";
import { createTeamAdvice } from "../../madeUp/teamAdvice";

const UNREADABLE: UndergroundAdvice = { readable: false };
const TO_SEND: TeamAdvice = createTeamAdvice({ slot: 1 });
const AWAY: TeamAdvice = createTeamAdvice({ slot: 0 });
const ALSO_AWAY: TeamAdvice = createTeamAdvice({ slot: 3 });
const ADVICE: KnownAdvice = { readable: true, recommended: [TO_SEND], slotsWithoutTeam: [2], away: [AWAY, ALSO_AWAY] };

describe("the popup", () => {
  it("shows the team that is recommended for its slot", () => {
    expect(getPopupContent(ADVICE, 1, undefined)).toBe(TO_SEND);
  });

  it("shows nothing for a slot without a recommended team, also when one is away there", () => {
    expect(getPopupContent(ADVICE, 0, undefined)).toBeUndefined();
    expect(getPopupContent(ADVICE, 4, undefined)).toBeUndefined();
  });

  it("shows nothing for another fight, or as long as nothing is known", () => {
    expect(getPopupContent(ADVICE, undefined, undefined)).toBeUndefined();
    expect(getPopupContent(UNREADABLE, undefined, undefined)).toBeUndefined();
    expect(getPopupContent(undefined, 1, undefined)).toBeUndefined();
  });

  it("says that too few Pokémon are left for a slot, and gives the same answer every time", () => {
    const content: PopupContent | undefined = getPopupContent(ADVICE, 2, undefined);

    expect(content).toEqual({ enoughPokemon: false });
    expect(getPopupContent(ADVICE, 2, undefined)).toBe(content);
  });

  it("shows a search for its slot, but not in place of what is known", () => {
    const search: SlotSearch = { searchedSlots: [1, 2, 4] };

    expect(getPopupContent(undefined, 1, search)).toBe(search);
    expect(getPopupContent(ADVICE, 4, search)).toBe(search);
    expect(getPopupContent(ADVICE, 1, search)).toBe(TO_SEND);
    expect(getPopupContent(UNREADABLE, 1, search)).toBe(UNREADABLE);
    expect(getPopupContent(undefined, 0, search)).toBeUndefined();
    expect(getPopupContent(undefined, undefined, search)).toBeUndefined();
  });

  it("says for every slot that the save can't be read", () => {
    expect(getPopupContent(UNREADABLE, 0, undefined)).toBe(UNREADABLE);
  });
});

describe("a slot", () => {
  it("shows the team that is away, and never the one to send", () => {
    expect(getTeamAway(ADVICE, 0)).toBe(AWAY);
    expect(getTeamAway(ADVICE, 1)).toBeUndefined();
    expect(getTeamAway(UNREADABLE, 0)).toBeUndefined();
    expect(getTeamAway(undefined, 0)).toBeUndefined();
  });

  it("loses its team when the page shows it as free, and only that one", () => {
    const left: UndergroundAdvice = forgetCollectedTeams(ADVICE, (slot: number) => slot === 0);

    expect(left).toEqual({ ...ADVICE, away: [ALSO_AWAY] });
    expect(forgetCollectedTeams(UNREADABLE, () => true)).toBe(UNREADABLE);
  });
});
