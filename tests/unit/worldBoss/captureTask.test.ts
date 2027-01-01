import { describe, expect, it } from "vitest";
import { WORLD_BOSS } from "../../../src/game/data/bosses/worldBoss";
import type { OwnedPokemon } from "../../../src/game/save/model/interfaces/ownedPokemon";
import type { Save } from "../../../src/game/save/model/interfaces/save";
import { findBossTeam } from "../../../src/teams/bossTeam";
import type { BossTask } from "../../../src/teams/model/interfaces/bossTask";
import { USUAL_RULES } from "../../../src/teams/teamRules";
import { createCaptureTask } from "../../../src/worldBoss/logic/captureTask";
import { createOwnedPokemon } from "../madeUp/ownedPokemon";
import { PAGE_FIGHTS, PATIENT } from "../madeUp/patientPortions";
import { ARCEUS, FIRE_ARCEUS, GARCHOMP, MEWTWO } from "../madeUp/pokemonIds";
import { requireTask } from "../madeUp/requireTask";
import { createLinkedSave } from "../madeUp/createLinkedSave";
import { createSave } from "../madeUp/createSave";
import { createSaveWithOneAway } from "../madeUp/createSaveWithOneAway";
import type { LinkedSave } from "../madeUp/model/interfaces/linkedSave";
import { createStrongPokemon } from "../madeUp/strongPokemon";

describe("createCaptureTask", () => {
  it("fights Arceus as a legendary in its zone, with the strength from the game's data", async () => {
    const task: BossTask = requireTask(createCaptureTask(ARCEUS, await createSave([])));

    expect(task).toMatchObject({ boss: { id: ARCEUS, level: 100 }, rules: USUAL_RULES });
    expect(task.boss.rank).toBeUndefined();
    expect(task.kind).toMatchObject({ highestLevel: 100, hasHitPointBoost: false });
    expect(task.kind.typeFactors.size).toBe(0);
    expect(task.kind.boss).toMatchObject({
      hitPoints: WORLD_BOSS.hitPoints,
      power: WORLD_BOSS.power,
      burstMove: "judgment",
    });
  });

  it("goes by the region of the boss for the rule about linked regions", async () => {
    const { save, fromKanto }: LinkedSave = await createLinkedSave();

    expect(createCaptureTask(ARCEUS, save)?.pokemon).toEqual([fromKanto]);
  });

  it("lets those fight who attacked the shield", async () => {
    const attacker: OwnedPokemon = createOwnedPokemon(GARCHOMP);
    const save: Save = await createSave([attacker], { wb: { ed: 3, day: 2, used: { [attacker.uid]: 1 } } });

    expect(createCaptureTask(ARCEUS, save)?.pokemon).toEqual([attacker]);
  });

  it("sends no form of Arceus against itself", async () => {
    const others: OwnedPokemon[] = [createOwnedPokemon(GARCHOMP)];
    const forms: OwnedPokemon[] = [ARCEUS, FIRE_ARCEUS].map((id: number) => createOwnedPokemon(id));

    expect(createCaptureTask(ARCEUS, await createSave([...forms, ...others]))?.pokemon).toEqual(others);
  });

  it("has nothing for another boss than the one in the data", async () => {
    expect(createCaptureTask(MEWTWO, await createSave([createOwnedPokemon(GARCHOMP)]))).toBeUndefined();
  });
});

describe("the team for the capture", () => {
  it("finds a team of four to six, never with one that is in the Underground", async () => {
    const pokemon: OwnedPokemon[] = createStrongPokemon();
    const [away]: OwnedPokemon[] = pokemon;
    const save: Save = await createSaveWithOneAway(pokemon, away);
    const team: OwnedPokemon[] = await findBossTeam(requireTask(createCaptureTask(ARCEUS, save)), PATIENT, PAGE_FIGHTS);

    expect(team.length).toBeGreaterThanOrEqual(4);
    expect(team.length).toBeLessThanOrEqual(6);
    expect(team).not.toContain(away);
  });

  it("is empty when there is nobody to send", async () => {
    const task: BossTask = requireTask(createCaptureTask(ARCEUS, await createSave([])));

    expect(await findBossTeam(task, PATIENT, PAGE_FIGHTS)).toEqual([]);
  });
});
