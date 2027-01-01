import { describe, expect, it } from "vitest";
import { estimateLeague } from "../../../src/eliteLeague/logic/leagueEstimate";
import { EstimateKind } from "../../../src/estimates/model/enums/estimateKind";
import type { WinEstimate } from "../../../src/estimates/model/interfaces/winEstimate";
import type { OwnedPokemon } from "../../../src/game/save/model/interfaces/ownedPokemon";
import type { Save } from "../../../src/game/save/model/interfaces/save";
import { createSave } from "../madeUp/createSave";
import { createOwnedPokemon } from "../madeUp/ownedPokemon";
import { PATIENT } from "../madeUp/patientPortions";
import { MAGIKARP } from "../madeUp/pokemonIds";
import { createStrongPokemon, createStrongTeam } from "../madeUp/strongPokemon";

const CHOICE: { region: string; tier: number } = { region: "kalos", tier: 1 };

describe("estimateLeague", () => {
  it("knows how often a team beats all trainers in a row, and counts the time of all of them", async () => {
    const strong: OwnedPokemon[] = createStrongTeam().map((pokemon: OwnedPokemon) => ({ ...pokemon, rank: 5 }));
    const weak: OwnedPokemon[] = Array.from({ length: 6 }, () => createOwnedPokemon(MAGIKARP, { level: 5 }));
    const winning: WinEstimate = await estimateLeague(CHOICE, await createSave(strong), strong, PATIENT);
    const losing: WinEstimate = await estimateLeague(CHOICE, await createSave(weak), weak, PATIENT);

    expect(winning.chance).toBeGreaterThan(0.9);
    // Each of the five trainers alone has a beginning and a rest before it of more than 15 seconds.
    expect(winning.seconds).toBeGreaterThan(5 * 15);
    expect(losing).toEqual({ kind: EstimateKind.Wins, chance: 0 });
  });

  it("fails for a league that the data doesn't know, and names it", async () => {
    const team: OwnedPokemon[] = createStrongPokemon();

    const save: Save = await createSave(team);

    await expect(estimateLeague({ region: "alola", tier: 1 }, save, team, PATIENT)).rejects.toThrow("alola");
  });
});
