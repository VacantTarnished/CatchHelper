import type { Mock } from "vitest";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createTeamMember } from "../../../../src/fights/fighters";
import { UNDERGROUND_FIGHT } from "../../../../src/fights/fightKinds";
import type { Fighter } from "../../../../src/fights/model/interfaces/fighter";
import { RULES, THEMES } from "../../../../src/game/data/gameData";
import type { Theme } from "../../../../src/game/data/model/interfaces/theme";
import type { OwnedPokemon } from "../../../../src/game/save/model/interfaces/ownedPokemon";
import { getEntryAt } from "../../../../src/lists/entryAt";
import { findDangerousFloor } from "../../../../src/underground/logic/floors/dangerousFloor";
import { Falls } from "../../../../src/underground/logic/floors/falls";
import type { Stage } from "../../../../src/underground/logic/floors/model/interfaces/stage";
import type { FallChances } from "../../../../src/estimates/model/types/fallChances";
import { SEEDS_OF_ESTIMATE } from "../../../../src/estimates/seeds";
import { Runs } from "../../../../src/underground/logic/floors/runs";
import { createOwnedPokemon } from "../../madeUp/ownedPokemon";
import { PATIENT } from "../../madeUp/patientPortions";
import { GARCHOMP, MAGIKARP, RAYQUAZA, VENUSAUR } from "../../madeUp/pokemonIds";

const THEME: Theme = getEntryAt([...THEMES.values()], 0);
/** A run ends up to about 40 floors before or after the mean. With 300 of them that leaves 2 for luck, and this is four times as much. */
const MOST_FLOORS_OFF: number = 8;

function createTeam(ids: readonly number[], changes: Partial<OwnedPokemon> = {}): Fighter[] {
  return ids.map((id: number) => createTeamMember(createOwnedPokemon(id, changes), UNDERGROUND_FIGHT));
}

function addUp(chances: FallChances): number {
  return chances.reduce((sum: number, chance: number) => sum + chance, 0);
}

function calculateMean(chances: FallChances): number {
  return chances.reduce((sum: number, chance: number, floor: number) => sum + chance * floor, 0);
}

/** Run by run from the start to the end, without stages and without leaving anything out. */
function calculateSlowMean(team: readonly Fighter[], start: number, count: number): number {
  const runs: Runs = new Runs(THEME, SEEDS_OF_ESTIMATE);
  runs.bringTeam(team);
  let sum: number = 0;

  for (let run: number = 0; run < count; run++) {
    sum += runs.findFall({ firstFloor: start, lastFloor: RULES.lastFloor, guarded: false }) ?? RULES.lastFloor;
  }

  return sum / count;
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("Falls", () => {
  it("lets every run end somewhere, but never before its start", async () => {
    const falls: Falls = new Falls(THEME, createTeam([GARCHOMP, VENUSAUR, RAYQUAZA]), PATIENT);

    for (const start of [1, 25, 100, 150]) {
      const chances: FallChances = await falls.calculateChances(start);

      expect(addUp(chances)).toBeCloseTo(1);
      expect(addUp(chances.slice(0, start))).toBe(0);
    }
  });

  it.each([0, 5])("comes to the same as going from floor to floor, rank %i", async (rank: number) => {
    const team: Fighter[] = createTeam([GARCHOMP, VENUSAUR, RAYQUAZA], { rank });
    const mean: number = calculateMean(await new Falls(THEME, team, PATIENT).calculateChances(1));

    expect(Math.abs(mean - calculateSlowMean(team, 1, 1000))).toBeLessThan(MOST_FLOORS_OFF);
  });

  it("doesn't take the floors before the first guard for safe when that guard isn't", async () => {
    const chances: FallChances = await new Falls(
      THEME,
      createTeam([MAGIKARP, MAGIKARP, MAGIKARP], { level: 5 }),
      PATIENT,
    ).calculateChances(1);

    expect(chances[1]).toBeGreaterThan(0.9);
  });

  it("simulates a stage once for all starts that lead there", async () => {
    const work: Mock<Runs["findFall"]> = vi.spyOn(Runs.prototype, "findFall");
    const falls: Falls = new Falls(THEME, createTeam([GARCHOMP, VENUSAUR, RAYQUAZA], { rank: 5 }), PATIENT);
    await falls.calculateChances(1);
    const calls: number = work.mock.calls.length;

    await falls.calculateChances(25);
    expect(work).toHaveBeenCalledTimes(calls);
  });
});

describe("findDangerousFloor", () => {
  it("is the first floor with a guard on which or after which a run ended", async () => {
    // Everyone gets past floor 130 here, and nobody past the guard of floor 140.
    vi.spyOn(Runs.prototype, "findFall").mockImplementation(({ firstFloor, lastFloor }: Stage) =>
      lastFloor > 140 ? Math.max(firstFloor, 140) : undefined,
    );

    expect(await findDangerousFloor(new Runs(THEME, SEEDS_OF_ESTIMATE), PATIENT)).toBe(140);
  });

  it("is floor 10 when there is danger everywhere, and floor 400 at the latest", async () => {
    const fight: Mock<Runs["findFall"]> = vi.spyOn(Runs.prototype, "findFall");

    fight.mockReturnValue(1);
    expect(await findDangerousFloor(new Runs(THEME, SEEDS_OF_ESTIMATE), PATIENT)).toBe(10);

    fight.mockReturnValue(undefined);
    expect(await findDangerousFloor(new Runs(THEME, SEEDS_OF_ESTIMATE), PATIENT)).toBe(400);
  });
});
