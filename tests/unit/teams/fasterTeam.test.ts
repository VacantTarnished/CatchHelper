import { describe, expect, it } from "vitest";
import { estimateBossFight } from "../../../src/estimates/bossEstimate";
import type { WinEstimate } from "../../../src/estimates/model/interfaces/winEstimate";
import { SEEDS_OF_ESTIMATE } from "../../../src/estimates/seeds";
import { createZoneFight } from "../../../src/fights/fightKinds";
import type { Seeds } from "../../../src/fights/model/interfaces/seeds";
import type { OwnedPokemon } from "../../../src/game/save/model/interfaces/ownedPokemon";
import { findBossTeam, findFastBossTeam } from "../../../src/teams/bossTeam";
import { chooseFastest } from "../../../src/teams/logic/fasterTeam";
import type { MeasuredTeam } from "../../../src/teams/logic/model/interfaces/measuredTeam";
import type { BossTask } from "../../../src/teams/model/interfaces/bossTask";
import { SEED_OF_MEASURING, SEEDS_OF_SEARCH } from "../../../src/teams/seeds";
import { createManyPokemon } from "../madeUp/manyPokemon";
import { createOwnedPokemon } from "../madeUp/ownedPokemon";
import { createBossTask } from "../madeUp/bossTask";
import { PAGE_FIGHTS, PATIENT } from "../madeUp/patientPortions";
import { MAGIKARP, RAYQUAZA, SNORLAX } from "../madeUp/pokemonIds";

const SPEED: number = 4;
/** The two percentage points that a faster team may lose. */
const HIGHEST_LOSS: number = 0.02;

function createTask(bossId: number, hitPoints: number, pokemon: readonly OwnedPokemon[]): BossTask {
  return createBossTask({
    kind: createZoneFight({ hitPoints, power: 0.6 }),
    boss: { id: bossId, level: 100 },
    pokemon,
  });
}

function createMeasured(chance: number, seconds: number): MeasuredTeam {
  return { team: [], chance, seconds };
}

describe("findFastBossTeam", () => {
  it.each([
    ["an easy boss", RAYQUAZA, 3],
    ["a boss that takes long", SNORLAX, 4],
  ])("needs less time against %s, and wins about as often", async (_: string, bossId: number, hitPoints: number) => {
    const task: BossTask = createTask(bossId, hitPoints, createManyPokemon());
    const surest: WinEstimate = await estimateBossFight(
      task,
      await findBossTeam(task, PATIENT, PAGE_FIGHTS),
      SPEED,
      PAGE_FIGHTS,
    );
    const fast: WinEstimate = await estimateBossFight(
      task,
      await findFastBossTeam(task, SPEED, PATIENT, PAGE_FIGHTS),
      SPEED,
      PAGE_FIGHTS,
    );

    expect(fast.seconds).toBeLessThan(surest.seconds ?? 0);
    expect(fast.chance).toBeGreaterThanOrEqual(surest.chance - HIGHEST_LOSS);
  });

  it("finds the same team for the same Pokémon, without changing the one that wins most", async () => {
    const task: BossTask = createTask(RAYQUAZA, 3, createManyPokemon());
    const surest: OwnedPokemon[] = await findBossTeam(task, PATIENT, PAGE_FIGHTS);
    const fast: OwnedPokemon[] = await findFastBossTeam(task, SPEED, PATIENT, PAGE_FIGHTS);

    expect(await findFastBossTeam(task, SPEED, PATIENT, PAGE_FIGHTS)).toEqual(fast);
    expect(await findBossTeam(task, PATIENT, PAGE_FIGHTS)).toEqual(surest);
  });

  it("keeps the surest team when none wins, and sends nobody when there is nobody", async () => {
    const weak: OwnedPokemon[] = [1, 2, 3, 4, 5].map(() => createOwnedPokemon(MAGIKARP, { level: 5 }));
    const hopeless: BossTask = createTask(RAYQUAZA, 10, weak);

    expect(await findFastBossTeam(hopeless, SPEED, PATIENT, PAGE_FIGHTS)).toEqual(
      await findBossTeam(hopeless, PATIENT, PAGE_FIGHTS),
    );
    expect(await findFastBossTeam({ ...hopeless, pokemon: [] }, SPEED, PATIENT, PAGE_FIGHTS)).toEqual([]);
  });
});

it("measures in other fights than those of the search and those of the estimate", () => {
  const others: number[] = [SEEDS_OF_SEARCH, SEEDS_OF_ESTIMATE].flatMap(({ fights, opponents }: Seeds) => [
    fights,
    opponents,
  ]);

  expect(others).not.toContain(SEED_OF_MEASURING);
});

describe("chooseFastest", () => {
  it("takes the fastest of those that win about as often as the best one", () => {
    const surest: MeasuredTeam = createMeasured(1, 60);
    const fast: MeasuredTeam = createMeasured(0.985, 40);

    expect(chooseFastest([surest, createMeasured(0.995, 50), fast], surest)).toBe(fast);
  });

  it("never takes one that wins more than 2 points less often, however fast it is", () => {
    const surest: MeasuredTeam = createMeasured(1, 60);

    expect(chooseFastest([surest, createMeasured(0.979, 10)], surest)).toBe(surest);
  });

  it("goes by the best success rate at a low one too, and leaves room for luck", () => {
    const surest: MeasuredTeam = createMeasured(0.5, 60);
    const almostAsSure: MeasuredTeam = createMeasured(0.497, 50);

    expect(chooseFastest([surest, almostAsSure, createMeasured(0.482, 10)], surest)).toBe(almostAsSure);
  });

  it.each([
    { best: 0.95, tooLow: 0.929, enough: 0.945 },
    { best: 0.15, tooLow: 0.134, enough: 0.1455 },
    { best: 0.1, tooLow: 0.089, enough: 0.099 },
  ])(
    "takes one that wins at most 2 points and a tenth less often than $best",
    ({ best, tooLow, enough }: Record<"best" | "tooLow" | "enough", number>) => {
      const surest: MeasuredTeam = createMeasured(best, 60);
      const almostAsSure: MeasuredTeam = createMeasured(enough, 50);

      expect(chooseFastest([surest, createMeasured(tooLow, 10), almostAsSure], surest)).toBe(almostAsSure);
    },
  );

  it("never gives up more than a tenth of the wins where little is won", () => {
    const surest: MeasuredTeam = createMeasured(0.03, 60);

    expect(chooseFastest([surest, createMeasured(0.0269, 10), createMeasured(0.01, 5)], surest)).toBe(surest);
  });

  it("keeps the surest team of the search as long as it wins at most a tenth less often than the best one", () => {
    const better: MeasuredTeam = createMeasured(0.03, 60);
    const almostAsSure: MeasuredTeam = createMeasured(0.0271, 40);
    const tooLow: MeasuredTeam = createMeasured(0.0269, 40);

    expect(chooseFastest([almostAsSure, better], almostAsSure)).toBe(almostAsSure);
    expect(chooseFastest([tooLow, better], tooLow)).toBe(better);
  });

  it("keeps the one that wins most as long as no other time looks shorter to the player", () => {
    const surest: MeasuredTeam = createMeasured(0.996, 177);

    // The player reads 2:55 min for both, and 2:50 min for the last one.
    expect(chooseFastest([surest, createMeasured(0.99, 173)], surest)).toBe(surest);
    const faster: MeasuredTeam = createMeasured(0.99, 172);
    expect(chooseFastest([surest, faster], surest)).toBe(faster);
  });

  it("takes the one that wins more often of two that look equally fast", () => {
    const surest: MeasuredTeam = createMeasured(1, 60);
    const sure: MeasuredTeam = createMeasured(0.995, 42);

    expect(chooseFastest([surest, createMeasured(0.985, 39), sure], surest)).toBe(sure);
  });

  it("counts from another team when that one wins more often than the surest of the search", () => {
    const surest: MeasuredTeam = createMeasured(0.95, 60);
    const better: MeasuredTeam = createMeasured(0.99, 58);

    expect(chooseFastest([surest, better, createMeasured(0.955, 40)], surest)).toBe(better);
  });

  it("gives up the surest team of the search when another one turns out to win much more often", () => {
    const surest: MeasuredTeam = createMeasured(0.95, 60);
    const better: MeasuredTeam = createMeasured(0.99, 70);

    expect(chooseFastest([surest, better], surest)).toBe(better);
  });
});
