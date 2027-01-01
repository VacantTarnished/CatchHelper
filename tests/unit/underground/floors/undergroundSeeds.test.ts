import { beforeEach, expect, it, vi } from "vitest";
import { SEEDS_OF_ESTIMATE } from "../../../../src/estimates/seeds";
import { THEMES } from "../../../../src/game/data/gameData";
import type { Theme } from "../../../../src/game/data/model/interfaces/theme";
import type { OwnedPokemon } from "../../../../src/game/save/model/interfaces/ownedPokemon";
import { getEntryAt } from "../../../../src/lists/entryAt";
import { SEEDS_OF_SEARCH } from "../../../../src/teams/seeds";
import { estimateFloors, estimateFloorsOfSentTeam } from "../../../../src/underground/logic/floors/floorEstimate";
import { recommendTeams } from "../../../../src/underground/logic/teams/teams";
import { usedSeeds } from "../../madeUp/notedSeeds";
import { PATIENT } from "../../madeUp/patientPortions";
import { createStrongPokemon } from "../../madeUp/strongPokemon";

const THEME: Theme = getEntryAt([...THEMES.values()], 0);
const STRONG: readonly OwnedPokemon[] = createStrongPokemon();
const TEAM: readonly OwnedPokemon[] = STRONG.slice(0, 3);
const LOOT_LOSS_PERCENT: number = 5;

vi.mock("../../../../src/random/randomNumbers", () => import("../../madeUp/notedSeeds"));

beforeEach(() => {
  usedSeeds.clear();
});

it("chooses a team in the fights of the search", async () => {
  await recommendTeams(STRONG, [{ slot: 0, theme: THEME }], 1, PATIENT);

  expect(usedSeeds).toEqual(new Set(Object.values(SEEDS_OF_SEARCH)));
});

it.each([
  ["a recommended team", (): Promise<unknown> => estimateFloors(THEME, TEAM, [1, 25], LOOT_LOSS_PERCENT, PATIENT)],
  ["a team that was sent", (): Promise<unknown> => estimateFloorsOfSentTeam(THEME, TEAM, [1, 25], PATIENT)],
])(
  "estimates the floors of %s in other fights than those that it was found in",
  async (_: string, estimate: () => Promise<unknown>) => {
    await estimate();

    expect(usedSeeds).toEqual(new Set(Object.values(SEEDS_OF_ESTIMATE)));
  },
);
