import { describe, expect, it } from "vitest";
import { estimateBossFight } from "../../../src/estimates/bossEstimate";
import type { WinEstimate } from "../../../src/estimates/model/interfaces/winEstimate";
import { createZoneFight } from "../../../src/fights/fightKinds";
import type { OwnedPokemon } from "../../../src/game/save/model/interfaces/ownedPokemon";
import type { BossTask } from "../../../src/teams/model/interfaces/bossTask";
import { createBossTask } from "../madeUp/bossTask";
import { PAGE_FIGHTS } from "../madeUp/patientPortions";
import { MAGIKARP } from "../madeUp/pokemonIds";
import { createStrongTeam } from "../madeUp/strongPokemon";

const TEAM: readonly OwnedPokemon[] = createStrongTeam();

function createTask(level: number, hitPoints: number = 1): BossTask {
  return createBossTask({
    kind: createZoneFight({ hitPoints, power: 1 }),
    boss: { id: MAGIKARP, level },
    pokemon: TEAM,
  });
}

async function estimate(task: BossTask, speed: number = 1): Promise<WinEstimate> {
  return estimateBossFight(task, TEAM, speed, PAGE_FIGHTS);
}

describe("estimateBossFight", () => {
  it("is sure of a team against a weak boss, and gives up on one against a boss that nobody can beat", async () => {
    expect((await estimate(createTask(5))).chance).toBe(1);
    expect(
      (await estimate({ ...createTask(100, 100_000), kind: createZoneFight({ hitPoints: 100_000, power: 50 }) }))
        .chance,
    ).toBe(0);
  });

  it("gives the same again, and a shorter time for a player with the higher speed", async () => {
    const task: BossTask = createTask(100);
    const slow: WinEstimate = await estimate(task);
    const fast: WinEstimate = await estimate(task, 4);

    expect(await estimate(task)).toEqual(slow);
    expect(fast.chance).toBe(slow.chance);
    expect(fast.seconds).toBeLessThan(slow.seconds ?? 0);
    expect(fast.seconds).toBeGreaterThanOrEqual((slow.seconds ?? Infinity) / 2.5);
  });
});
