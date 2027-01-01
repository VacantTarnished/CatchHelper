import type { Mock } from "vitest";
import { describe, expect, it, vi } from "vitest";
import { estimateBossFight } from "../../../src/estimates/bossEstimate";
import { EstimateKind } from "../../../src/estimates/model/enums/estimateKind";
import type { WinEstimate } from "../../../src/estimates/model/interfaces/winEstimate";
import { createEliteFight } from "../../../src/fights/fightKinds";
import type { OwnedPokemon } from "../../../src/game/save/model/interfaces/ownedPokemon";
import type { TierTeam } from "../../../src/teamRow/model/interfaces/tierTeam";
import { findTierTeam, isGoodForAllTiers } from "../../../src/teamRow/tierTeam";
import { findBossTeam } from "../../../src/teams/bossTeam";
import type { BossTask } from "../../../src/teams/model/interfaces/bossTask";
import { ELITE_RULES } from "../../../src/teams/teamRules";
import { createBossTask } from "../madeUp/bossTask";
import { PAGE_FIGHTS, PATIENT } from "../madeUp/patientPortions";
import { RAYQUAZA } from "../madeUp/pokemonIds";
import { createVariedPokemon } from "../madeUp/manyPokemon";

const SPEED: number = 4;
const TIERS: readonly number[] = [1, 2, 3, 4, 5];
const HIGHEST_TIER: number = 5;
const POKEMON: readonly OwnedPokemon[] = createVariedPokemon();
/** How strong the boss is in the highest tier. */
const EASY: number = 0.45;
const HARD: number = 0.64;

/** A boss that gets stronger from tier to tier, as the game's do. */
function createTask(tier: number, highestPower: number, pokemon: readonly OwnedPokemon[] = POKEMON): BossTask {
  return createBossTask({
    kind: createEliteFight({ tier, hitPoints: 4, power: highestPower - (HIGHEST_TIER - tier) / 20 }),
    boss: { id: RAYQUAZA, level: 100, rank: 1 },
    pokemon,
    rules: ELITE_RULES,
  });
}

function findPlainTeam(task: BossTask, onSearch?: () => void): Promise<OwnedPokemon[]> {
  return findBossTeam(task, PATIENT, PAGE_FIGHTS, onSearch);
}

function findTeam(tier: number, highestPower: number, tellAboutSearch?: () => void): Promise<TierTeam> {
  return findTierTeam(
    createTask(tier, highestPower),
    createTask(HIGHEST_TIER, highestPower),
    findPlainTeam,
    SPEED,
    PAGE_FIGHTS,
    tellAboutSearch,
  );
}

async function estimateHighestTier(highestPower: number): Promise<WinEstimate> {
  const task: BossTask = createTask(HIGHEST_TIER, highestPower);

  return estimateBossFight(task, await findBossTeam(task, PATIENT, PAGE_FIGHTS), SPEED, PAGE_FIGHTS);
}

describe("findTierTeam", () => {
  it("gives every tier the team for the highest one when that is good there", async () => {
    const team: OwnedPokemon[] = await findBossTeam(createTask(HIGHEST_TIER, EASY), PATIENT, PAGE_FIGHTS);
    expect((await estimateHighestTier(EASY)).chance).toBeGreaterThan(0.8);

    for (const tier of TIERS) {
      expect(await findTeam(tier, EASY)).toEqual({ team });
    }
  });

  it("gives every tier a team of its own when none is good in the highest one", async () => {
    const teams: (readonly OwnedPokemon[])[] = [];
    const teamForHighest: OwnedPokemon[] = await findBossTeam(createTask(HIGHEST_TIER, HARD), PATIENT, PAGE_FIGHTS);
    expect((await estimateHighestTier(HARD)).chance).toBeLessThan(0.8);

    for (const tier of TIERS) {
      const { team, teamForHighest: found }: TierTeam = await findTeam(tier, HARD);
      teams.push(team);
      expect(team).toEqual(await findBossTeam(createTask(tier, HARD), PATIENT, PAGE_FIGHTS));
      expect(found).toEqual(teamForHighest);
    }

    expect(teams[0]).not.toEqual(teams.at(-1));
  });

  it("says only once that it searches, also when it has to search twice", async () => {
    const tellAboutSearch: Mock<() => void> = vi.fn();
    await findTeam(1, HARD, tellAboutSearch);

    expect(tellAboutSearch).toHaveBeenCalledOnce();
  });

  it("sends nobody when there is nobody", async () => {
    expect(
      await findTierTeam(
        createTask(1, EASY, []),
        createTask(HIGHEST_TIER, EASY, []),
        findPlainTeam,
        SPEED,
        PAGE_FIGHTS,
      ),
    ).toEqual({
      team: [],
    });
  });
});

describe("isGoodForAllTiers", () => {
  it.each([
    [0.794, false],
    [0.795, true],
    [0.8, true],
    [1, true],
    [0, false],
  ])("goes by the percentage that the player reads: %d", (chance: number, isGood: boolean) => {
    expect(isGoodForAllTiers({ kind: EstimateKind.Wins, chance })).toBe(isGood);
  });
});
