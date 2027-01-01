import { describe, expect, it } from "vitest";
import type { BossRules } from "../../../src/fights/model/interfaces/bossRules";
import { findLegendaryZone } from "../../../src/game/data/bosses/legendaryZones";
import type { ZoneBoss } from "../../../src/game/data/bosses/model/interfaces/zoneBoss";
import type { OwnedPokemon } from "../../../src/game/save/model/interfaces/ownedPokemon";
import type { Save } from "../../../src/game/save/model/interfaces/save";
import { createZoneTask } from "../../../src/legendaryZones/logic/zoneTask";
import type { ZoneChoice } from "../../../src/legendaryZones/model/interfaces/zoneChoice";
import { findBossTeam } from "../../../src/teams/bossTeam";
import type { BossTask } from "../../../src/teams/model/interfaces/bossTask";
import { ELITE_RULES, USUAL_RULES } from "../../../src/teams/teamRules";
import { createOwnedPokemon } from "../madeUp/ownedPokemon";
import { PAGE_FIGHTS, PATIENT } from "../madeUp/patientPortions";
import { ARCEUS, DEOXYS, GARCHOMP, MEWTWO, SNORLAX } from "../madeUp/pokemonIds";
import { requireTask } from "../madeUp/requireTask";
import { createLinkedSave } from "../madeUp/createLinkedSave";
import { createSave } from "../madeUp/createSave";
import { createSaveWithOneAway } from "../madeUp/createSaveWithOneAway";
import type { LinkedSave } from "../madeUp/model/interfaces/linkedSave";
import { createStrongPokemon } from "../madeUp/strongPokemon";

const ATTACK_DEOXYS: number = 38601;
const XERNEAS: number = 716;
const DOUSE_GENESECT: number = 64901;

function getStrength(zoneId: number, bossId: number): ZoneBoss {
  const boss: ZoneBoss | undefined = findLegendaryZone(zoneId)?.bosses.find(({ id }: ZoneBoss) => id === bossId);

  if (boss === undefined) {
    throw new Error(`The game's data has no boss ${bossId} in the zone ${zoneId}.`);
  }

  return boss;
}

describe("createZoneTask", () => {
  it("takes the strength of the boss in its zone from the game's data, and the usual rules for the team", async () => {
    const save: Save = await createSave(createStrongPokemon());
    const task: BossTask | undefined = createZoneTask({ zoneId: MEWTWO, bossId: MEWTWO }, save);
    const { hitPoints, power }: ZoneBoss = getStrength(MEWTWO, MEWTWO);

    expect(task).toMatchObject({ boss: { id: MEWTWO, level: 100 }, rules: USUAL_RULES });
    expect(task?.boss.rank).toBeUndefined();
    expect(task?.kind.boss).toMatchObject({ hitPoints, power, burstMove: "psystrike" } satisfies Partial<BossRules>);
    expect(task?.kind.highestLevel).toBe(100);
    expect(task?.pokemon).toEqual(save.pokemon);
  });

  it.each([1, 2, 3, 4, 5])("gives the boss of Elite %i that rank, and the rules of the Elite", async (tier: number) => {
    const task: BossTask | undefined = createZoneTask({ zoneId: MEWTWO, bossId: MEWTWO, tier }, await createSave([]));

    expect(task).toMatchObject({ boss: { id: MEWTWO, level: 100, rank: tier }, rules: ELITE_RULES });
    expect(task?.kind.boss).toMatchObject(getStrength(MEWTWO, MEWTWO).eliteTiers?.[tier - 1] ?? {});
  });

  it("makes the shiny Elite as strong as the game's data says, with the rank and the rules of Elite V", async () => {
    const choice: ZoneChoice = { zoneId: MEWTWO, bossId: MEWTWO, tier: 5, shiny: true };
    const task: BossTask | undefined = createZoneTask(choice, await createSave([]));

    expect(task).toMatchObject({ boss: { level: 100, rank: 5, statFactor: 1.15 }, rules: ELITE_RULES });
    expect(task?.kind.boss?.power).toBe(getStrength(MEWTWO, MEWTWO).shinyElite?.power);
    expect(task?.kind.boss?.power).not.toBe(getStrength(MEWTWO, MEWTWO).eliteTiers?.[4]?.power);
  });

  it("knows the shiny Elite of a form that has no other Elite", async () => {
    const choice: ZoneChoice = { zoneId: DOUSE_GENESECT, bossId: DOUSE_GENESECT, tier: 5, shiny: true };

    expect(createZoneTask(choice, await createSave([]))?.boss.statFactor).toBe(1.15);
  });

  it("tells the forms of a legendary apart", async () => {
    const task: BossTask | undefined = createZoneTask({ zoneId: DEOXYS, bossId: ATTACK_DEOXYS }, await createSave([]));

    expect(task?.boss.id).toBe(ATTACK_DEOXYS);
    expect(task?.kind.boss?.hitPoints).toBe(getStrength(DEOXYS, ATTACK_DEOXYS).hitPoints);
    expect(task?.kind.boss?.hitPoints).not.toBe(getStrength(DEOXYS, DEOXYS).hitPoints);
  });

  it("goes by the zone's region for the rule about linked regions", async () => {
    const { save, fromKalos, fromKanto }: LinkedSave = await createLinkedSave();

    expect(createZoneTask({ zoneId: MEWTWO, bossId: MEWTWO }, save)?.pokemon).toEqual([fromKanto]);
    expect(createZoneTask({ zoneId: XERNEAS, bossId: XERNEAS }, save)?.pokemon).toEqual([fromKalos]);
  });

  it.each<[string, ZoneChoice]>([
    ["a zone that isn't in the data, such as that of the world boss", { zoneId: ARCEUS, bossId: ARCEUS }],
    ["a boss that isn't in this zone", { zoneId: MEWTWO, bossId: ARCEUS }],
    ["an Elite that the game doesn't have", { zoneId: DOUSE_GENESECT, bossId: DOUSE_GENESECT, tier: 1 }],
    ["a shiny Elite of a lower tier", { zoneId: MEWTWO, bossId: MEWTWO, tier: 4, shiny: true }],
    ["a sixth tier", { zoneId: MEWTWO, bossId: MEWTWO, tier: 6 }],
  ])("has nothing for %s", async (_: string, choice: ZoneChoice) => {
    expect(createZoneTask(choice, await createSave([]))).toBeUndefined();
  });
});

async function findTeam(choice: ZoneChoice, save: Save): Promise<OwnedPokemon[]> {
  return findBossTeam(requireTask(createZoneTask(choice, save)), PATIENT, PAGE_FIGHTS);
}

describe("the team for a legendary", () => {
  it("finds a team of four to six among those who are free", async () => {
    const pokemon: OwnedPokemon[] = createStrongPokemon();
    const [away]: OwnedPokemon[] = pokemon;
    const save: Save = await createSaveWithOneAway(pokemon, away);
    const team: OwnedPokemon[] = await findTeam({ zoneId: MEWTWO, bossId: MEWTWO, tier: 5 }, save);
    const shinyTeam: OwnedPokemon[] = await findTeam({ zoneId: MEWTWO, bossId: MEWTWO, tier: 5, shiny: true }, save);

    expect(shinyTeam).not.toContain(away);
    expect(team.length).toBeGreaterThanOrEqual(4);
    expect(team.length).toBeLessThanOrEqual(6);
    expect(team).not.toContain(away);
  });

  it("shows whom there is when that is fewer than the smallest team", async () => {
    const pokemon: OwnedPokemon[] = [createOwnedPokemon(GARCHOMP), createOwnedPokemon(SNORLAX)];
    const team: OwnedPokemon[] = await findTeam({ zoneId: MEWTWO, bossId: MEWTWO }, await createSave(pokemon));

    expect(team).toHaveLength(2);
    expect(await findTeam({ zoneId: MEWTWO, bossId: MEWTWO }, await createSave([]))).toEqual([]);
  });
});
