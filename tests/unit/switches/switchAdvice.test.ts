import { describe, expect, it } from "vitest";
import type { OwnedPokemon } from "../../../src/game/save/model/interfaces/ownedPokemon";
import { SwitchKind } from "../../../src/switches/model/enums/switchKind";
import type { SwitchAdvice } from "../../../src/switches/model/interfaces/switchAdvice";
import { listSwitchAdvice } from "../../../src/switches/switchAdvice";
import { switchAllOn } from "../../../src/switches/switchedMoves";
import { createOwnedPokemon } from "../madeUp/ownedPokemon";
import { BUTTERFREE, TYRANITAR } from "../madeUp/pokemonIds";
import { FOUL_PLAY } from "../madeUp/switchedFight";

function createWithout(...moves: string[]): OwnedPokemon {
  return createOwnedPokemon(TYRANITAR, { switchedOffMoves: new Set(moves) });
}

function adviseToSwitchOn(own: OwnedPokemon): SwitchAdvice[] {
  return listSwitchAdvice([switchAllOn(own)], [own]);
}

describe("listSwitchAdvice", () => {
  it("names what stays on when most has to go, conditions first", () => {
    const own: OwnedPokemon = createOwnedPokemon(BUTTERFREE, { level: 15 });
    const wanted: OwnedPokemon = {
      ...own,
      switchedOffMoves: new Set(["confusion", "gust", "poison-powder", "stun-spore", "supersonic", "bug-bite"]),
    };
    const [advice]: SwitchAdvice[] = listSwitchAdvice([wanted], [own]);

    expect(advice?.kind).toBe(SwitchKind.LeaveOn);
    expect(advice?.moves[0]).toBe("sleep-powder");
    expect(advice?.moves).toContain("tackle");
  });

  it("names one attack to switch on again, and says all when there are several", () => {
    expect(adviseToSwitchOn(createWithout(FOUL_PLAY))).toMatchObject([
      { kind: SwitchKind.SwitchOn, moves: [FOUL_PLAY] },
    ]);
    expect(adviseToSwitchOn(createWithout(FOUL_PLAY, "crunch"))).toMatchObject([{ kind: SwitchKind.SwitchAllOn }]);
  });

  it("says nothing about who has the wanted switches, in whatever order they were made", () => {
    const own: OwnedPokemon = createWithout(FOUL_PLAY, "crunch");
    const wanted: OwnedPokemon = { ...own, switchedOffMoves: new Set(["crunch", FOUL_PLAY]) };

    expect(listSwitchAdvice([own], [own])).toEqual([]);
    expect(listSwitchAdvice([wanted], [own])).toEqual([]);
  });
});
