import { describe, expect, it } from "vitest";
import { createBossFighters } from "../../../src/bossFights/bossFighters";
import type { OwnedPokemon } from "../../../src/game/save/model/interfaces/ownedPokemon";
import { findGiversBeside } from "../../../src/teams/logic/giversBeside";
import type { Raider } from "../../../src/teams/logic/model/interfaces/raider";
import { toRaider } from "../../../src/teams/logic/raiders";
import type { BossTask } from "../../../src/teams/model/interfaces/bossTask";
import { createBossTask } from "../madeUp/bossTask";
import { createOwnedPokemon } from "../madeUp/ownedPokemon";
import { PATIENT } from "../madeUp/patientPortions";
import { PICHU, SNORLAX, TYRANITAR } from "../madeUp/pokemonIds";

/** No electric attack hurts Primal Groudon, and Pichu has no others. */
const GROUDON: number = 73831;

describe("findGiversBeside", () => {
  it("finds who only gives the boss conditions without any attack switched off, unless they are a raider already", async () => {
    const task: BossTask = createBossTask({ boss: { id: GROUDON, level: 100 } });
    const pokemon: OwnedPokemon[] = [PICHU, SNORLAX, TYRANITAR].map((id: number) => createOwnedPokemon(id));
    const [pichu]: Raider[] = pokemon.map((entry: OwnedPokemon) => toRaider(entry, task.kind));
    const challenge: Parameters<typeof findGiversBeside>[1] = {
      pokemon,
      opponents: createBossFighters(task),
      kind: task.kind,
    };

    expect((await findGiversBeside([], challenge, PATIENT)).map(({ key }: Raider) => key)).toEqual([pichu?.key]);
    expect(await findGiversBeside(pichu ? [pichu] : [], challenge, PATIENT)).toEqual([]);
  });
});
