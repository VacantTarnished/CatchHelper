import { describe, expect, it } from "vitest";
import { findLegendaryMegaRaid } from "../../../src/game/data/bosses/legendaryMegaRaids";
import type { LegendaryMegaRaid } from "../../../src/game/data/bosses/model/interfaces/legendaryMegaRaid";
import type { OwnedPokemon } from "../../../src/game/save/model/interfaces/ownedPokemon";
import type { Save } from "../../../src/game/save/model/interfaces/save";
import { createLegendaryRaidTask } from "../../../src/megaRaids/logic/legendaryRaidTask";
import type { LegendaryRaidChoice } from "../../../src/megaRaids/model/interfaces/legendaryRaidChoice";
import { findBossTeam } from "../../../src/teams/bossTeam";
import type { BossTask } from "../../../src/teams/model/interfaces/bossTask";
import { ELITE_RULES } from "../../../src/teams/teamRules";
import { createOwnedPokemon } from "../madeUp/ownedPokemon";
import { PAGE_FIGHTS, PATIENT } from "../madeUp/patientPortions";
import { GARCHOMP, MEGA_BLASTOISE, MEGA_CHARIZARD_X, RESHIRAM, SNORLAX, ZEKROM } from "../madeUp/pokemonIds";
import { requireTask } from "../madeUp/requireTask";
import { createLinkedSave } from "../madeUp/createLinkedSave";
import { createSave } from "../madeUp/createSave";
import { createSaveWithOneAway } from "../madeUp/createSaveWithOneAway";
import type { LinkedSave } from "../madeUp/model/interfaces/linkedSave";
import { createStrongPokemon } from "../madeUp/strongPokemon";

const PRIMAL_GROUDON: number = 73831;
const MEGA_SLOWBRO: number = 70801;

function getRaid(bossId: number): LegendaryMegaRaid {
  const raid: LegendaryMegaRaid | undefined = findLegendaryMegaRaid(bossId);

  if (raid === undefined) {
    throw new Error(`The game's data has no Legendary Mega Raid against ${bossId}.`);
  }

  return raid;
}

describe("createLegendaryRaidTask", () => {
  it.each([1, 2, 3, 4, 5])("gives the boss of tier %i that rank, and the rules of the Elite", async (tier: number) => {
    const task: BossTask | undefined = createLegendaryRaidTask(
      { bossId: PRIMAL_GROUDON, tier, shiny: false },
      await createSave([]),
    );

    expect(task).toMatchObject({
      boss: { id: PRIMAL_GROUDON, level: 100, rank: tier },
      rules: ELITE_RULES,
    });
    expect(task?.boss.statFactor).toBeUndefined();
    expect(task?.kind.highestRank).toBe(tier);
    expect(task?.kind.boss).toMatchObject({
      ...getRaid(PRIMAL_GROUDON).tiers[tier - 1],
      burstMove: "precipice-blades",
    });
  });

  it("makes the shiny boss stronger by its own numbers", async () => {
    const task: BossTask | undefined = createLegendaryRaidTask(
      { bossId: PRIMAL_GROUDON, tier: 5, shiny: true },
      await createSave([]),
    );
    const { hitPoints, power, statFactor }: LegendaryMegaRaid["shinyBoss"] = getRaid(PRIMAL_GROUDON).shinyBoss;

    expect(statFactor).toBeGreaterThan(1);
    expect(task?.boss).toMatchObject({ rank: 5, statFactor });
    expect(task?.kind.boss).toMatchObject({ hitPoints, power });
  });

  it("goes by the raid's region for the rule about linked regions", async () => {
    const { save, fromKalos }: LinkedSave = await createLinkedSave();

    expect(createLegendaryRaidTask({ bossId: PRIMAL_GROUDON, tier: 1, shiny: false }, save)?.pokemon).toEqual([
      fromKalos,
    ]);
  });

  it.each<[string, LegendaryRaidChoice]>([
    ["a boss that doesn't come in this raid", { bossId: MEGA_SLOWBRO, tier: 1, shiny: false }],
    ["a tier that the game doesn't have", { bossId: PRIMAL_GROUDON, tier: 6, shiny: false }],
  ])("has nothing for %s", async (_: string, choice: LegendaryRaidChoice) => {
    const save: Save = await createSave([createOwnedPokemon(GARCHOMP)]);

    expect(createLegendaryRaidTask(choice, save)).toBeUndefined();
  });
});

const FIRST_TIER: LegendaryRaidChoice = { bossId: PRIMAL_GROUDON, tier: 1, shiny: false };

async function findTeam(save: Save): Promise<OwnedPokemon[]> {
  return findBossTeam(requireTask(createLegendaryRaidTask(FIRST_TIER, save)), PATIENT, PAGE_FIGHTS);
}

describe("the team for the Legendary Mega Raid", () => {
  it("never recommends one whose expedition in the Underground isn't collected", async () => {
    const pokemon: OwnedPokemon[] = createStrongPokemon();
    const [away]: OwnedPokemon[] = await findTeam(await createSave(pokemon));
    const save: Save = await createSaveWithOneAway(pokemon, away);
    const team: OwnedPokemon[] = await findTeam(save);

    expect(team.length).toBeGreaterThanOrEqual(4);
    expect(team.length).toBeLessThanOrEqual(6);
    expect(team).not.toContain(away);
  });

  it("holds one legendary, one Mega and one of each species at most", async () => {
    const ids: number[] = [RESHIRAM, ZEKROM, MEGA_CHARIZARD_X, MEGA_BLASTOISE, GARCHOMP, SNORLAX];
    const pokemon: OwnedPokemon[] = [...ids, GARCHOMP].map((id: number, place: number) =>
      createOwnedPokemon(id, { shiny: place === ids.length }),
    );
    const team: OwnedPokemon[] = await findTeam(await createSave(pokemon));

    expect(team).toHaveLength(4);
    expect(new Set(team.map(({ species }: OwnedPokemon) => species.id)).size).toBe(4);
    expect(team.filter(({ species }: OwnedPokemon) => species.legendary)).toHaveLength(1);
    expect(team.filter(({ species }: OwnedPokemon) => species.group === "mega")).toHaveLength(1);
  });
});
