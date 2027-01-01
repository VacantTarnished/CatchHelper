import { describe, expect, it } from "vitest";
import { findLeagueTeam } from "../../../src/eliteLeague/logic/leagueTeam";
import type { OwnedPokemon } from "../../../src/game/save/model/interfaces/ownedPokemon";
import type { Save } from "../../../src/game/save/model/interfaces/save";
import { createOwnedPokemon } from "../madeUp/ownedPokemon";
import { PATIENT } from "../madeUp/patientPortions";
import { METAGROSS, RAYQUAZA, RESHIRAM, ZEKROM } from "../madeUp/pokemonIds";
import { createLinkedSave } from "../madeUp/createLinkedSave";
import { createSave } from "../madeUp/createSave";
import type { LinkedSave } from "../madeUp/model/interfaces/linkedSave";
import { createStrongPokemon } from "../madeUp/strongPokemon";

describe("findLeagueTeam", () => {
  it("finds six, and never someone who is still in the Underground", async () => {
    const pokemon: OwnedPokemon[] = createStrongPokemon();
    const away: OwnedPokemon[] = pokemon.slice(0, 2);
    const slot: object = { bay: 0, team: away.map(({ uid }: OwnedPokemon) => uid), recalled: true };
    const everyone: OwnedPokemon[] = await findLeagueTeam(
      { region: "kanto", tier: 1 },
      await createSave(pokemon),
      PATIENT,
    );
    const save: Save = await createSave(pokemon, { under: { slots: [slot] } });
    const team: OwnedPokemon[] = await findLeagueTeam({ region: "kanto", tier: 1 }, save, PATIENT);

    expect(everyone).toEqual(expect.arrayContaining(away));
    expect(new Set(team)).toEqual(new Set(pokemon.slice(2)));
  });

  it("keeps to the rules of the Elite: one legendary, and no two of the same", async () => {
    const legendary: OwnedPokemon[] = [RAYQUAZA, RESHIRAM, ZEKROM].map((id: number) => createOwnedPokemon(id));
    const save: Save = await createSave([
      ...createStrongPokemon(),
      ...legendary,
      createOwnedPokemon(METAGROSS, { shiny: true }),
    ]);
    const team: OwnedPokemon[] = await findLeagueTeam({ region: "unova", tier: 5 }, save, PATIENT);

    expect(team).toHaveLength(6);
    expect(new Set(team.map(({ species }: OwnedPokemon) => species.id)).size).toBe(6);
    expect(team.filter((member: OwnedPokemon) => legendary.includes(member)).length).toBeLessThanOrEqual(1);
  });

  it("goes by the league's region for the rule about linked regions", async () => {
    const { save, fromKalos, fromKanto }: LinkedSave = await createLinkedSave();

    expect(await findLeagueTeam({ region: "kanto", tier: 1 }, save, PATIENT)).toEqual([fromKanto]);
    expect(await findLeagueTeam({ region: "kalos", tier: 1 }, save, PATIENT)).toEqual([fromKalos]);
  });

  it.each([
    { region: "alola", tier: 1 },
    { region: "kanto", tier: 6 },
  ])(
    "has nobody for tier $tier in $region, which the data doesn't know",
    async (choice: { region: string; tier: number }) => {
      expect(await findLeagueTeam(choice, await createSave(createStrongPokemon()), PATIENT)).toEqual([]);
    },
  );
});
