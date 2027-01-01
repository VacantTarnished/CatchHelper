import type { Mock } from "vitest";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createTeamMember } from "../../../../src/fights/fighters";
import { UNDERGROUND_FIGHT } from "../../../../src/fights/fightKinds";
import { THEMES } from "../../../../src/game/data/gameData";
import type { Theme } from "../../../../src/game/data/model/interfaces/theme";
import type { OwnedPokemon } from "../../../../src/game/save/model/interfaces/ownedPokemon";
import { Runs } from "../../../../src/underground/logic/floors/runs";
import type { Finalist } from "../../../../src/underground/logic/teams/model/interfaces/finalist";
import type { FreeSlot } from "../../../../src/underground/logic/teams/model/interfaces/freeSlot";
import type { Plan } from "../../../../src/underground/logic/teams/model/types/plan";
import { chooseBestPlan } from "../../../../src/underground/logic/teams/planTrials";
import { createOwnedPokemon } from "../../madeUp/ownedPokemon";
import { PATIENT } from "../../madeUp/patientPortions";
import {
  BLASTOISE,
  CHARIZARD,
  GARCHOMP,
  MAGIKARP,
  METAGROSS,
  PIKACHU,
  RAYQUAZA,
  SNORLAX,
} from "../../madeUp/pokemonIds";

const SLOTS: FreeSlot[] = [...THEMES.values()].slice(0, 2).map((theme: Theme, slot: number) => ({ slot, theme }));

function createTeam(...ids: number[]): Finalist[] {
  return ids.map((id: number) => {
    const pokemon: OwnedPokemon = createOwnedPokemon(id);

    return { pokemon, fighter: createTeamMember(pokemon, UNDERGROUND_FIGHT), group: String(id), wins: [] };
  });
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("chooseBestPlan", () => {
  const strong: Finalist[] = createTeam(GARCHOMP, RAYQUAZA, METAGROSS);
  const weak: Finalist[] = createTeam(MAGIKARP, PIKACHU, CHARIZARD);
  const other: Finalist[] = createTeam(BLASTOISE, SNORLAX, PIKACHU);

  it("takes the plan whose teams get further, whatever the quick look says", async () => {
    const worse: Plan = [weak, other];
    const better: Plan = [strong, other];

    expect(await chooseBestPlan([worse, better], SLOTS, PATIENT)).toBe(better);
    expect(await chooseBestPlan([better, worse], SLOTS, PATIENT)).toBe(better);
  });

  it("keeps the cheapest one when they get equally far", async () => {
    vi.spyOn(Runs.prototype, "findFall").mockReturnValue(100);
    const cheapest: Plan = [weak, other];

    expect(await chooseBestPlan([cheapest, [strong, other], [other, weak]], SLOTS, PATIENT)).toBe(cheapest);
  });

  it("chooses the same every time", async () => {
    const plans: Plan[] = [
      [strong, other],
      [other, strong],
    ];
    const first: Plan = await chooseBestPlan(plans, SLOTS, PATIENT);

    expect(await chooseBestPlan(plans, SLOTS, PATIENT)).toBe(first);
  });

  it("lets nobody fight for a single plan, or in a slot that gets the same team anyway", async () => {
    const bring: Mock<Runs["bringTeam"]> = vi.spyOn(Runs.prototype, "bringTeam");
    await chooseBestPlan([[strong, other]], SLOTS, PATIENT);
    expect(bring).not.toHaveBeenCalled();

    await chooseBestPlan(
      [
        [strong, other],
        [weak, other],
      ],
      SLOTS,
      PATIENT,
    );
    expect(bring).toHaveBeenCalledTimes(2);
  });

  it("counts a slot that gets nobody as no floor", async () => {
    vi.spyOn(Runs.prototype, "findFall").mockReturnValue(100);
    const both: Plan = [strong, other];

    expect(await chooseBestPlan([[strong, []], both], SLOTS, PATIENT)).toBe(both);
  });
});
