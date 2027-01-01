import { describe, expect, it } from "vitest";
import { findCandyTeam } from "../../../src/candyFactory/logic/candyTeam";
import type { OwnedPokemon } from "../../../src/game/save/model/interfaces/ownedPokemon";
import type { Save } from "../../../src/game/save/model/interfaces/save";
import { createOwnedPokemon } from "../madeUp/ownedPokemon";
import { PATIENT } from "../madeUp/patientPortions";
import { CHARIZARD, MAGIKARP } from "../madeUp/pokemonIds";
import { createLinkedSave } from "../madeUp/createLinkedSave";
import { createSave } from "../madeUp/createSave";
import type { LinkedSave } from "../madeUp/model/interfaces/linkedSave";
import { createStrongPokemon } from "../madeUp/strongPokemon";

describe("findCandyTeam", () => {
  it("finds six, and never someone who is still in the Underground", async () => {
    const pokemon: OwnedPokemon[] = createStrongPokemon();
    const [away]: OwnedPokemon[] = pokemon;
    const everyone: OwnedPokemon[] = await findCandyTeam("ice", await createSave(pokemon), PATIENT);
    const save: Save = await createSave(pokemon, { under: { slots: [{ bay: 0, team: [away?.uid], res: { fl: 9 } }] } });
    const team: OwnedPokemon[] = await findCandyTeam("ice", save, PATIENT);

    expect(everyone).toContain(away);
    expect(team).toHaveLength(6);
    expect(team).not.toContain(away);
  });

  it("finds the same team again, whatever the order in the save", async () => {
    const pokemon: OwnedPokemon[] = createStrongPokemon();
    const team: OwnedPokemon[] = await findCandyTeam("fairy", await createSave(pokemon), PATIENT);

    expect(await findCandyTeam("fairy", await createSave(pokemon.toReversed()), PATIENT)).toEqual(team);
  });

  it("goes by the type of the day", async () => {
    const fire: OwnedPokemon = createOwnedPokemon(CHARIZARD);
    const save: Save = await createSave([...createStrongPokemon(), fire, createOwnedPokemon(MAGIKARP)]);

    expect(await findCandyTeam("bug", save, PATIENT)).toContain(fire);
    expect(await findCandyTeam("rock", save, PATIENT)).not.toContain(fire);
  });

  it("leaves out those from the region that another one is linked to", async () => {
    const { save, fromKanto }: LinkedSave = await createLinkedSave();

    expect(await findCandyTeam("steel", save, PATIENT)).toEqual([fromKanto]);
  });

  it("has nobody for a type that isn't in the data, and for a player without Pokémon", async () => {
    expect(await findCandyTeam("sound", await createSave(createStrongPokemon()), PATIENT)).toEqual([]);
    expect(await findCandyTeam("constructor", await createSave(createStrongPokemon()), PATIENT)).toEqual([]);
    expect(await findCandyTeam("steel", await createSave([]), PATIENT)).toEqual([]);
  });
});
