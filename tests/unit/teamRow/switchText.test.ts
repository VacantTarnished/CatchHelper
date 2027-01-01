import { afterEach, describe, expect, it, vi } from "vitest";
import * as names from "../../../src/game/data/names";
import { SwitchKind } from "../../../src/switches/model/enums/switchKind";
import { toSwitchText } from "../../../src/teamRow/ui/switchText";
import { FOUL_PLAY } from "../madeUp/switchedFight";

vi.mock(import("../../../src/game/data/names"), { spy: true });

afterEach(() => {
  vi.mocked(names.getMoveName).mockReset();
});

describe("toSwitchText", () => {
  it("says what to do around the name of the Pokémon", () => {
    expect(toSwitchText({ kind: SwitchKind.LeaveOn, moves: ["stun-spore", "tackle"] }, "en")).toEqual({
      before: "",
      after: ": leave only Stun Spore and Tackle on",
    });
    expect(toSwitchText({ kind: SwitchKind.SwitchOn, moves: [FOUL_PLAY] }, "en").after).toBe(
      ": switch Foul Play back on",
    );
  });

  it("takes the name of a move as it is, whatever signs are in it", () => {
    vi.mocked(names.getMoveName).mockReturnValue("$& {name} $1");

    expect(toSwitchText({ kind: SwitchKind.SwitchOn, moves: [FOUL_PLAY] }, "en")).toEqual({
      before: "",
      after: ": switch $& {name} $1 back on",
    });
  });
});
