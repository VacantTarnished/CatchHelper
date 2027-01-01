import { describe, expect, it } from "vitest";
import { estimateBossFight } from "../../../src/estimates/bossEstimate";
import { createZoneFight } from "../../../src/fights/fightKinds";
import type { OwnedPokemon } from "../../../src/game/save/model/interfaces/ownedPokemon";
import { Measurements } from "../../../src/improvements/logic/measurements";
import type { TeamRecord } from "../../../src/improvements/logic/model/interfaces/teamRecord";
import { calculateMean } from "../../../src/improvements/logic/sample";
import type { BossTask } from "../../../src/teams/model/interfaces/bossTask";
import { createBossTask } from "../madeUp/bossTask";
import { PAGE_FIGHTS } from "../madeUp/patientPortions";
import { createStrongTeam } from "../madeUp/strongPokemon";

const SPEED: number = 4;
const FIGHTS: number = 2000;
const TEAM: readonly OwnedPokemon[] = createStrongTeam();
const WEAK_TEAM: readonly OwnedPokemon[] = TEAM.map((pokemon: OwnedPokemon) => ({ ...pokemon, level: 60 }));

function createTask(hitPoints: number, power: number): BossTask {
  return createBossTask({ kind: createZoneFight({ hitPoints, power }), pokemon: TEAM });
}

function measureOnce(task: BossTask, team: readonly OwnedPokemon[] = TEAM): Promise<TeamRecord> {
  return new Measurements(task, SPEED, PAGE_FIGHTS).measure(team, FIGHTS);
}

describe("Measurements", () => {
  it("wins about as often as the estimate that the player reads", async () => {
    const task: BossTask = createTask(4, 0.9);
    const { wins }: TeamRecord = await measureOnce(task);

    expect(wins / FIGHTS).toBeCloseTo((await estimateBossFight(task, TEAM, SPEED, PAGE_FIGHTS)).chance, 1);
  });

  it("goes on with a team that it knows, whatever the order, and only as far as is missing", async () => {
    const measurements: Measurements = new Measurements(createTask(4, 0.9), SPEED, PAGE_FIGHTS);
    const measured: TeamRecord = await measurements.measure(TEAM, 100);

    expect(await measurements.measure(TEAM.toReversed(), 50)).toBe(measured);
    expect(measured.success.count).toBe(100);
    expect(await measurements.measure(TEAM, 300)).toBe(measured);
    expect(measured.success.count).toBe(300);
    expect(await measurements.measure(WEAK_TEAM, 100)).not.toBe(measured);
  });

  it("tells by the boss's HP which of two teams does better that never win", async () => {
    const hopeless: BossTask = createTask(30, 1);
    const [strong, weak]: TeamRecord[] = [await measureOnce(hopeless), await measureOnce(hopeless, WEAK_TEAM)];

    expect([strong?.wins, weak?.wins]).toEqual([0, 0]);
    expect(strong && calculateMean(strong.success)).toBeGreaterThan((weak && calculateMean(weak.success)) ?? 1);
  });

  it("counts a win far more than the HP of the boss", async () => {
    const { wins, success }: TeamRecord = await measureOnce(createTask(4, 0.9));

    expect(calculateMean(success)).toBeGreaterThanOrEqual(wins / FIGHTS);
    expect(calculateMean(success)).toBeLessThanOrEqual(wins / FIGHTS + 0.1);
  });
});
