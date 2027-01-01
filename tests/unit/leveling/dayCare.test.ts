import { describe, expect, it } from "vitest";
import { LinkSide } from "../../../src/game/save/model/enums/linkSide";
import type { OwnedPokemon } from "../../../src/game/save/model/interfaces/ownedPokemon";
import type { Save } from "../../../src/game/save/model/interfaces/save";
import { findDayCareWay, listShinyFamily } from "../../../src/leveling/logic/dayCare";
import { DayCareWay } from "../../../src/leveling/model/enums/dayCareWay";
import { BULBASAUR, DITTO, MEGA_VENUSAUR, PICHU, PIKACHU, RAICHU } from "../madeUp/pokemonIds";
import { createOwnedPokemon } from "../madeUp/ownedPokemon";
import { createSave } from "../madeUp/createSave";
import { createJourney } from "./madeUp/journeys";

async function findWay(
  pokemon: OwnedPokemon,
  others: readonly OwnedPokemon[],
  changes: Partial<Save> = {},
): Promise<DayCareWay | undefined> {
  const save: Save = { ...(await createSave([pokemon, ...others])), ...changes };

  return findDayCareWay(pokemon, listShinyFamily(pokemon, save), save.journey?.link?.to);
}

describe("findDayCareWay", () => {
  it.each([
    [PIKACHU, RAICHU],
    [RAICHU, PICHU],
    [PIKACHU, PIKACHU],
    [MEGA_VENUSAUR, BULBASAUR],
  ])("finds for %i a shiny %i", async (id: number, relative: number) => {
    const pokemon: OwnedPokemon = createOwnedPokemon(id);

    expect(await findWay(pokemon, [createOwnedPokemon(relative, { shiny: true })])).toBe(DayCareWay.Relative);
    expect(await findWay(pokemon, [createOwnedPokemon(relative)])).toBeUndefined();
  });

  it("finds nothing in another family", async () => {
    expect(await findWay(createOwnedPokemon(PIKACHU), [createOwnedPokemon(BULBASAUR, { shiny: true })])).toBe(
      undefined,
    );
  });

  it("finds one that is in the day care already", async () => {
    const inDayCare: OwnedPokemon[] = [createOwnedPokemon(RAICHU, { shiny: true })];

    expect(await findWay(createOwnedPokemon(PIKACHU), [], { inDayCare })).toBe(DayCareWay.Relative);
  });

  it("says when only the Pokémon itself is shiny, but not for Ditto, who feeds nobody", async () => {
    expect(await findWay(createOwnedPokemon(PIKACHU, { shiny: true }), [])).toBe(DayCareWay.Itself);
    expect(await findWay(createOwnedPokemon(DITTO, { shiny: true }), [])).toBeUndefined();
  });

  it("leaves out those on the other side of two linked regions", async () => {
    const others: OwnedPokemon[] = [createOwnedPokemon(RAICHU, { shiny: true, homeRegion: "johto" })];
    const linked: Partial<Save> = {
      journey: createJourney({ link: { from: "kanto", to: "johto", side: LinkSide.OldRegions } }),
    };

    expect(await findWay(createOwnedPokemon(PIKACHU), others, linked)).toBeUndefined();
    expect(await findWay(createOwnedPokemon(PIKACHU, { homeRegion: "johto" }), others, linked)).toBe(
      DayCareWay.Relative,
    );
  });
});
