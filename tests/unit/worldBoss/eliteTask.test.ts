import { describe, expect, it } from "vitest";
import type { Opponent } from "../../../src/fights/model/interfaces/opponent";
import type { WorldBossElite } from "../../../src/game/data/bosses/model/interfaces/worldBossElite";
import { WORLD_BOSS } from "../../../src/game/data/bosses/worldBoss";
import { RULES } from "../../../src/game/data/gameData";
import type { OwnedPokemon } from "../../../src/game/save/model/interfaces/ownedPokemon";
import type { Save } from "../../../src/game/save/model/interfaces/save";
import { getEntryAt } from "../../../src/lists/entryAt";
import { findBossTeam } from "../../../src/teams/bossTeam";
import type { BossTask } from "../../../src/teams/model/interfaces/bossTask";
import { ELITE_RULES } from "../../../src/teams/teamRules";
import { createEliteTask } from "../../../src/worldBoss/logic/eliteTask";
import type { EliteChoice } from "../../../src/worldBoss/model/interfaces/eliteChoice";
import { createSave } from "../madeUp/createSave";
import { createOwnedPokemon } from "../madeUp/ownedPokemon";
import { PAGE_FIGHTS, PATIENT } from "../madeUp/patientPortions";
import { ARCEUS, FIRE_ARCEUS, GARCHOMP, ICE_ARCEUS, MEWTWO } from "../madeUp/pokemonIds";
import { requireTask } from "../madeUp/requireTask";
import { createStrongPokemon } from "../madeUp/strongPokemon";

const TYPES: readonly string[] = ["fire", "normal", "ice"];
const CHOICE: EliteChoice = { bossId: ARCEUS, types: TYPES, tier: 2, shiny: false };
const { tiers, shiny: shinyFactors, usualStrength }: WorldBossElite = WORLD_BOSS.elite;
/** As the save has it: the HP of the shiny and of the usual one, and then the power of both. */
const STRENGTHS: readonly number[] = [1.5, 2, 0.5, 0.75];

function createSaveOfWeek(types: readonly string[]): Promise<Save> {
  return createSave([], { wb: { fight: { first: 1, n: 1, types, hpx: STRENGTHS } } });
}

describe("createEliteTask", () => {
  it("fights Arceus in its three forms, each with the strike of its type", async () => {
    const task: BossTask = requireTask(createEliteTask(CHOICE, await createSave([])));
    const forms: Opponent[] = [task.boss, ...(task.otherForms ?? [])];

    expect(forms).toMatchObject(
      [FIRE_ARCEUS, ARCEUS, ICE_ARCEUS].map((id: number) => ({ id, level: RULES.maxLevel, rank: 2 })),
    );
    expect(task.kind.boss?.burstMovesOfForms).toEqual(["judgment-fire", "judgment", "judgment-ice"]);
    expect(task.rules).toBe(ELITE_RULES);
  });

  it("takes the usual strength until the save has that of the week with these types, in whatever order", async () => {
    const { hitPoints, power }: (typeof tiers)[number] = getEntryAt(tiers, 1);
    const usual: object = {
      hitPoints: usualStrength.elite.hitPoints * hitPoints,
      power: usualStrength.elite.power * power,
    };

    expect(createEliteTask(CHOICE, await createSave([]))?.kind.boss).toMatchObject(usual);
    expect(createEliteTask(CHOICE, await createSaveOfWeek(["fire", "water", "ice"]))?.kind.boss).toMatchObject(usual);
    expect(createEliteTask(CHOICE, await createSaveOfWeek(TYPES.toReversed()))?.kind.boss).toMatchObject({
      hitPoints: 2 * hitPoints,
      power: 0.75 * power,
    });
  });

  it("makes the shiny one stronger by its stats, with a strength of its own", async () => {
    const choice: EliteChoice = { ...CHOICE, tier: RULES.maxRank, shiny: true };
    const task: BossTask = requireTask(createEliteTask(choice, await createSaveOfWeek(TYPES)));

    expect([task.boss, ...(task.otherForms ?? [])]).toMatchObject(
      TYPES.map(() => ({ rank: RULES.maxRank, statFactor: shinyFactors.statFactor })),
    );
    expect(task.kind.boss).toMatchObject({
      hitPoints: 1.5 * shinyFactors.hitPoints,
      power: 0.5 * shinyFactors.power,
    });
  });

  it("has nothing for a boss, a tier or a type that the game's data doesn't know", async () => {
    const save: Save = await createSave([createOwnedPokemon(GARCHOMP)]);

    expect(createEliteTask({ ...CHOICE, bossId: MEWTWO }, save)).toBeUndefined();
    expect(createEliteTask({ ...CHOICE, tier: 6 }, save)).toBeUndefined();
    expect(createEliteTask({ ...CHOICE, types: ["fire", "sound", "ice"] }, save)).toBeUndefined();
  });

  it("finds a team by the rules of an Elite, without any Arceus", async () => {
    const pokemon: OwnedPokemon[] = [createOwnedPokemon(FIRE_ARCEUS), ...createStrongPokemon()];
    const task: BossTask = requireTask(createEliteTask(CHOICE, await createSave(pokemon)));
    const team: OwnedPokemon[] = await findBossTeam(task, PATIENT, PAGE_FIGHTS);

    expect(team.length).toBeGreaterThanOrEqual(4);
    expect(team.filter(({ species }: OwnedPokemon) => species.id === FIRE_ARCEUS)).toEqual([]);
    expect(team.filter(({ species }: OwnedPokemon) => species.legendary === true).length).toBeLessThanOrEqual(1);
  });
});
