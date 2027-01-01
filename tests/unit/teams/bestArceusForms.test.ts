import { describe, expect, it } from "vitest";
import { createOpponent } from "../../../src/fights/fighters";
import { createZoneFight } from "../../../src/fights/fightKinds";
import type { FightKind } from "../../../src/fights/model/interfaces/fightKind";
import type { OwnedPokemon } from "../../../src/game/save/model/interfaces/ownedPokemon";
import { findBossTeam } from "../../../src/teams/bossTeam";
import { leaveOutUnusedForms } from "../../../src/teams/logic/bestArceusForms";
import { createBossTask } from "../madeUp/bossTask";
import { createOwnedPokemon } from "../madeUp/ownedPokemon";
import { PAGE_FIGHTS, PATIENT } from "../madeUp/patientPortions";
import { FIRE_ARCEUS, ICE_ARCEUS, RAYQUAZA, SNORLAX, WATER_ARCEUS } from "../madeUp/pokemonIds";

const KIND: FightKind = createZoneFight({ hitPoints: 1, power: 1 });
const SHINY: Partial<OwnedPokemon> = { shiny: true };

describe("leaveOutUnusedForms", () => {
  it("keeps of the plain and of the shiny forms the one that does best against the boss, and everyone else", () => {
    // Rayquaza is a Dragon and Flying type, which ice hurts most. It resists fire and water.
    const snorlax: OwnedPokemon = createOwnedPokemon(SNORLAX);
    const plain: OwnedPokemon[] = [WATER_ARCEUS, ICE_ARCEUS].map((id: number) => createOwnedPokemon(id));
    const shiny: OwnedPokemon[] = [ICE_ARCEUS, FIRE_ARCEUS].map((id: number) => createOwnedPokemon(id, SHINY));
    const left: readonly OwnedPokemon[] = leaveOutUnusedForms(
      [...plain, snorlax, ...shiny],
      createOpponent({ id: RAYQUAZA, level: 100 }, KIND),
      KIND,
    );

    expect(left).toEqual([plain[1], snorlax, shiny[0]]);
  });
});

describe("findBossTeam", () => {
  it("names the form of Arceus that the game lets fight", async () => {
    const pokemon: OwnedPokemon[] = [WATER_ARCEUS, FIRE_ARCEUS, ICE_ARCEUS].map((id: number) => createOwnedPokemon(id));

    expect(await findBossTeam(createBossTask({ pokemon }), PATIENT, PAGE_FIGHTS)).toEqual([pokemon[2]]);
  });
});
