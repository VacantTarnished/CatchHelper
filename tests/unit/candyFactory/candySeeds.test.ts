import { beforeEach, expect, it, vi } from "vitest";
import { estimateCandyFloors } from "../../../src/candyFactory/logic/candyEstimate";
import { findCandyTeam } from "../../../src/candyFactory/logic/candyTeam";
import { SEEDS_OF_ESTIMATE } from "../../../src/estimates/seeds";
import type { OwnedPokemon } from "../../../src/game/save/model/interfaces/ownedPokemon";
import { SEEDS_OF_SEARCH } from "../../../src/teams/seeds";
import { createSave } from "../madeUp/createSave";
import { usedSeeds } from "../madeUp/notedSeeds";
import { PATIENT } from "../madeUp/patientPortions";
import { createStrongTeam } from "../madeUp/strongPokemon";

const STRONG: readonly OwnedPokemon[] = createStrongTeam();

vi.mock("../../../src/random/randomNumbers", () => import("../madeUp/notedSeeds"));

beforeEach(() => {
  usedSeeds.clear();
});

it("estimates a team in other fights and on other floors than those that it was found in, also for its start floor", async () => {
  await findCandyTeam("ice", await createSave(STRONG), PATIENT);
  expect(usedSeeds).toEqual(new Set(Object.values(SEEDS_OF_SEARCH)));
  usedSeeds.clear();

  await estimateCandyFloors("ice", STRONG, PATIENT);
  expect(usedSeeds).toEqual(new Set(Object.values(SEEDS_OF_ESTIMATE)));
});
