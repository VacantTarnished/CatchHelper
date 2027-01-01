import { describe, expect, it } from "vitest";
import { estimateCandyFloors } from "../../../src/candyFactory/logic/candyEstimate";
import { EstimateKind } from "../../../src/estimates/model/enums/estimateKind";
import type { FallEstimate } from "../../../src/estimates/model/interfaces/fallEstimate";
import type { OwnedPokemon } from "../../../src/game/save/model/interfaces/ownedPokemon";
import { createOwnedPokemon } from "../madeUp/ownedPokemon";
import { PATIENT } from "../madeUp/patientPortions";
import { MAGIKARP } from "../madeUp/pokemonIds";
import { createStrongTeam } from "../madeUp/strongPokemon";

const STRONG: readonly OwnedPokemon[] = createStrongTeam();

describe("estimateCandyFloors", () => {
  it("names the floors on which a team falls, higher ones for a stronger team", async () => {
    const strong: FallEstimate = await estimateCandyFloors("ice", STRONG, PATIENT);
    const weak: FallEstimate = await estimateCandyFloors("ice", [createOwnedPokemon(MAGIKARP, { level: 1 })], PATIENT);

    expect(weak).toEqual({ kind: EstimateKind.Falls, lowestFall: 1, highestFall: 1 });
    expect(strong.lowestFall).toBeGreaterThan(10);
    expect(strong.highestFall).toBeGreaterThanOrEqual(strong.lowestFall);
    expect(await estimateCandyFloors("ice", STRONG, PATIENT)).toEqual(strong);
  });

  it("fails for a type that isn't in the data, and names it", async () => {
    await expect(estimateCandyFloors("sound", STRONG, PATIENT)).rejects.toThrow("sound");
  });
});
