import { describe, expect, it } from "vitest";
import type { BossRules } from "../../../src/fights/model/interfaces/bossRules";
import { findChapterMegaRaid, SHINY_BOSS_STAT_FACTOR } from "../../../src/game/data/bosses/chapterMegaRaids";
import type { ChapterMegaRaid } from "../../../src/game/data/bosses/model/interfaces/chapterMegaRaid";
import type { OwnedPokemon } from "../../../src/game/save/model/interfaces/ownedPokemon";
import type { Save } from "../../../src/game/save/model/interfaces/save";
import { createChapterRaidTask } from "../../../src/megaRaids/logic/chapterRaidTask";
import { findBossTeam } from "../../../src/teams/bossTeam";
import type { BossTask } from "../../../src/teams/model/interfaces/bossTask";
import { USUAL_RULES } from "../../../src/teams/teamRules";
import { createOwnedPokemon } from "../madeUp/ownedPokemon";
import { PAGE_FIGHTS, PATIENT } from "../madeUp/patientPortions";
import { GARCHOMP, SNORLAX } from "../madeUp/pokemonIds";
import { requireTask } from "../madeUp/requireTask";
import { createLinkedSave } from "../madeUp/createLinkedSave";
import { createSave } from "../madeUp/createSave";
import { createSaveWithOneAway } from "../madeUp/createSaveWithOneAway";
import type { LinkedSave } from "../madeUp/model/interfaces/linkedSave";
import { createStrongPokemon } from "../madeUp/strongPokemon";

const MEGA_SLOWBRO: number = 70801;
const MEGA_LUCARIO: number = 74481;
const MEGA_MEWTWO_X: number = 71501;

function getRaid(bossId: number): ChapterMegaRaid {
  const raid: ChapterMegaRaid | undefined = findChapterMegaRaid(bossId);

  if (raid === undefined) {
    throw new Error(`The game's data has no Mega Raid against ${bossId}.`);
  }

  return raid;
}

describe("createChapterRaidTask", () => {
  it("takes the strength of the boss from the game's data, and the usual rules for the team", async () => {
    const save: Save = await createSave(createStrongPokemon());
    const task: BossTask | undefined = createChapterRaidTask({ bossId: MEGA_SLOWBRO, shiny: false }, save);
    const { hitPoints, power, typeFactors }: ChapterMegaRaid = getRaid(MEGA_SLOWBRO);

    expect(task).toMatchObject({ boss: { id: MEGA_SLOWBRO, level: 100 }, rules: USUAL_RULES });
    expect(task?.boss.rank).toBeUndefined();
    expect(task?.boss.statFactor).toBeUndefined();
    expect(task?.kind.boss).toMatchObject({ hitPoints, power } satisfies Partial<BossRules>);
    expect([...(task?.kind.typeFactors ?? [])]).toEqual(typeFactors);
    expect(task?.pokemon).toEqual(save.pokemon);
  });

  it("makes the boss stronger when the game shows it as a shiny", async () => {
    const task: BossTask | undefined = createChapterRaidTask(
      { bossId: MEGA_SLOWBRO, shiny: true },
      await createSave([]),
    );

    expect(SHINY_BOSS_STAT_FACTOR).toBeGreaterThan(1);
    expect(task?.boss.statFactor).toBe(SHINY_BOSS_STAT_FACTOR);
  });

  it("goes by the region of the chapter for the rule about linked regions", async () => {
    const { save, fromKalos, fromKanto }: LinkedSave = await createLinkedSave();

    expect(createChapterRaidTask({ bossId: MEGA_SLOWBRO, shiny: false }, save)?.pokemon).toEqual([fromKanto]);
    expect(createChapterRaidTask({ bossId: MEGA_LUCARIO, shiny: false }, save)?.pokemon).toEqual([fromKalos]);
  });

  it("has nothing for a boss that is in no chapter", async () => {
    const save: Save = await createSave([createOwnedPokemon(GARCHOMP)]);

    expect(createChapterRaidTask({ bossId: MEGA_MEWTWO_X, shiny: false }, save)).toBeUndefined();
  });
});

async function findTeam(save: Save): Promise<OwnedPokemon[]> {
  return findBossTeam(
    requireTask(createChapterRaidTask({ bossId: MEGA_SLOWBRO, shiny: false }, save)),
    PATIENT,
    PAGE_FIGHTS,
  );
}

describe("the team for the Mega Raid of a chapter", () => {
  it("never recommends one whose expedition in the Underground isn't collected", async () => {
    const pokemon: OwnedPokemon[] = createStrongPokemon();
    const everybody: OwnedPokemon[] = await findTeam(await createSave(pokemon));
    const [away]: OwnedPokemon[] = everybody;
    const team: OwnedPokemon[] = await findTeam(await createSaveWithOneAway(pokemon, away));

    expect(team.length).toBeGreaterThanOrEqual(4);
    expect(team.length).toBeLessThanOrEqual(6);
    expect(team).not.toContain(away);
  });

  it("shows whom there is when that is fewer than the smallest team", async () => {
    const save: Save = await createSave([createOwnedPokemon(GARCHOMP), createOwnedPokemon(SNORLAX)]);

    expect(await findTeam(save)).toHaveLength(2);
  });
});
