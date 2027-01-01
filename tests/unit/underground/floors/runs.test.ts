import { describe, expect, it } from "vitest";
import type { Fighter } from "../../../../src/fights/model/interfaces/fighter";
import type { Theme } from "../../../../src/game/data/model/interfaces/theme";
import type { Stage } from "../../../../src/underground/logic/floors/model/interfaces/stage";
import { Runs } from "../../../../src/underground/logic/floors/runs";
import { SEEDS_OF_SEARCH } from "../../../../src/teams/seeds";
import { createMadeUpFighter } from "../../madeUp/fighter";
import { GARCHOMP, MAGIKARP } from "../../madeUp/pokemonIds";

const EASY: Theme = { key: "made-up", opponents: [MAGIKARP], guards: [MAGIKARP] };
const HARD_GUARDS: Theme = { ...EASY, guards: [GARCHOMP] };
const RUNS: number = 200;

/** Always acts first and beats every Magikarp with one hit, but has no chance against a Garchomp, which does it no less harm. */
const ONLY_FOR_WEAK_ONES: Fighter = createMadeUpFighter({ stats: { hitPoints: 1, attack: 9000, speed: 100_000 } });
const UNBEATABLE: Fighter = createMadeUpFighter({
  stats: { hitPoints: 1_000_000, attack: 100_000, defense: 100_000, specialDefense: 100_000, speed: 100_000 },
});
const HOPELESS: Fighter = createMadeUpFighter({ stats: { hitPoints: 1, attack: 1, defense: 1, speed: 1 } });

function findFalls(theme: Theme, team: readonly Fighter[], stage: Stage, count: number = RUNS): (number | undefined)[] {
  const runs: Runs = new Runs(theme, SEEDS_OF_SEARCH);
  runs.bringTeam(team);

  return Array.from({ length: count }, () => runs.findFall(stage));
}

describe("Runs", () => {
  it("brings an unbeatable team to the end", () => {
    const falls: (number | undefined)[] = findFalls(
      HARD_GUARDS,
      [UNBEATABLE],
      { firstFloor: 1, lastFloor: 60, guarded: false },
      20,
    );

    expect(new Set(falls)).toEqual(new Set([undefined]));
  });

  it("ends on the first floor with a hopeless team", () => {
    const falls: (number | undefined)[] = findFalls(EASY, [HOPELESS, HOPELESS, HOPELESS], {
      firstFloor: 50,
      lastFloor: 60,
      guarded: false,
    });

    expect(new Set(falls)).toEqual(new Set([50]));
  });

  it("begins with the guard of a guarded stage, and leaves the one of its last floor out", () => {
    const guarded: Stage = { firstFloor: 100, lastFloor: 110, guarded: true };
    const untilNextGuard: Stage = { firstFloor: 101, lastFloor: 110, guarded: false };

    expect(new Set(findFalls(HARD_GUARDS, [ONLY_FOR_WEAK_ONES], guarded))).toEqual(new Set([100]));
    expect(new Set(findFalls(HARD_GUARDS, [ONLY_FOR_WEAK_ONES], untilNextGuard))).toEqual(new Set([undefined]));
  });

  it("meets the guards in between", () => {
    const beyondOneGuard: Stage = { firstFloor: 101, lastFloor: 120, guarded: false };

    expect(new Set(findFalls(HARD_GUARDS, [ONLY_FOR_WEAK_ONES], beyondOneGuard))).toEqual(new Set([110]));
  });

  it("lets the guards that a stage begins with take turns", () => {
    const oneStrong: Theme = { ...EASY, guards: [MAGIKARP, GARCHOMP] };

    expect(findFalls(oneStrong, [ONLY_FOR_WEAK_ONES], { firstFloor: 100, lastFloor: 100, guarded: true }, 4)).toEqual([
      undefined,
      100,
      undefined,
      100,
    ]);
  });

  it("draws those further on, so that the same one can come twice in a row", () => {
    const oneStrong: Theme = { ...EASY, guards: [MAGIKARP, GARCHOMP] };
    const falls: (number | undefined)[] = findFalls(oneStrong, [ONLY_FOR_WEAK_ONES], {
      firstFloor: 101,
      lastFloor: 140,
      guarded: false,
    });

    // With turns every run would end on one of the first two guard floors.
    expect(new Set(falls)).toContain(130);
  });

  it("carries wounds over from floor to floor, until a camp or a guard heals them", () => {
    const wounded: Fighter = createMadeUpFighter({ stats: { hitPoints: 400, attack: 100_000, speed: 1 } });
    const early: (number | undefined)[] = findFalls(EASY, [wounded], {
      firstFloor: 100,
      lastFloor: 100,
      guarded: false,
    });
    const later: (number | undefined)[] = findFalls(EASY, [wounded], {
      firstFloor: 100,
      lastFloor: 109,
      guarded: false,
    });

    expect(new Set(early)).toEqual(new Set([undefined]));
    expect(later.some((fall: number | undefined) => fall !== undefined)).toBe(true);
  });

  it("goes the same way every time", () => {
    const stage: Stage = { firstFloor: 1, lastFloor: 300, guarded: false };
    const team: Fighter[] = [ONLY_FOR_WEAK_ONES, createMadeUpFighter()];

    expect(findFalls(HARD_GUARDS, team, stage)).toEqual(findFalls(HARD_GUARDS, team, stage));
  });
});
