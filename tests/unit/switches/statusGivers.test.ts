import { describe, expect, it } from "vitest";
import { createBossFighters } from "../../../src/bossFights/bossFighters";
import type { OwnedPokemon } from "../../../src/game/save/model/interfaces/ownedPokemon";
import { isStatusGiver, listStatusGivers } from "../../../src/switches/statusGivers";
import { listKeysInUse } from "../../../src/switches/switchedMoves";
import type { BossTask } from "../../../src/teams/model/interfaces/bossTask";
import { createBossTask } from "../madeUp/bossTask";
import { createOwnedPokemon } from "../madeUp/ownedPokemon";
import { BUTTERFREE, CHARIZARD, DITTO, HOOPA, SNORLAX, VIVILLON } from "../madeUp/pokemonIds";

/** Psychic and Ghost: Normal attacks don't hurt it. */
const AGAINST_HOOPA: BossTask = createBossTask({ boss: { id: HOOPA, level: 100 } });
const HIGHEST_LEVEL: number = 100;

function list(pokemon: OwnedPokemon, task: BossTask = AGAINST_HOOPA): OwnedPokemon[] {
  return listStatusGivers(pokemon, createBossFighters(task), task.kind);
}

function listLeftOn(pokemon: OwnedPokemon): string[] {
  return listKeysInUse(pokemon).sort();
}

describe("listStatusGivers", () => {
  it("leaves the moves that give a condition on, all of them or one, and one attack that the boss is immune to", () => {
    const givers: string[][] = list(createOwnedPokemon(BUTTERFREE)).map((giver: OwnedPokemon) => listLeftOn(giver));

    expect(givers[0]).toContain("tackle");
    expect(givers[0]).toContain("sleep-powder");
    expect(givers[0]?.length).toBeGreaterThan(2);
    expect(givers).toContainEqual(["sleep-powder", "tackle"]);
    expect(givers.every((moves: string[]) => moves.includes("tackle"))).toBe(true);
  });

  it("has none for a boss that is hurt by every attack, and for a Pokémon without a move that gives a condition", () => {
    const againstSnorlax: BossTask = createBossTask({ boss: { id: SNORLAX, level: 100 } });

    expect(list(createOwnedPokemon(BUTTERFREE), againstSnorlax)).toEqual([]);
    expect(list(createOwnedPokemon(DITTO))).toEqual([]);
  });

  it("takes an attack that only one form of the boss is immune to when there is none for all of them", () => {
    const forms: BossTask = createBossTask({
      boss: { id: SNORLAX, level: 100 },
      otherForms: [{ id: HOOPA, level: 100 }],
    });
    const givers: OwnedPokemon[] = list(createOwnedPokemon(VIVILLON), forms);

    expect(givers).not.toEqual([]);
    expect(givers.every((giver: OwnedPokemon) => listLeftOn(giver).includes("tackle"))).toBe(true);
  });

  it("switches off what the Pokémon learns later too, and doesn't care what the player has switched off", () => {
    const [giver]: OwnedPokemon[] = list(createOwnedPokemon(VIVILLON, { level: 30 }));
    const [sameGiver]: OwnedPokemon[] = list(
      createOwnedPokemon(VIVILLON, { level: 30, switchedOffMoves: new Set(["tackle", "stun-spore"]) }),
    );

    expect(giver && listLeftOn({ ...giver, level: HIGHEST_LEVEL })).toEqual(giver && listLeftOn(giver));
    expect(sameGiver?.switchedOffMoves).toEqual(giver?.switchedOffMoves);
  });
});

describe("isStatusGiver", () => {
  it("tells who already gives nothing but conditions", () => {
    const isGiver: (pokemon: OwnedPokemon) => boolean = (pokemon: OwnedPokemon) =>
      isStatusGiver(pokemon, createBossFighters(AGAINST_HOOPA), AGAINST_HOOPA.kind);
    const [giver]: OwnedPokemon[] = list(createOwnedPokemon(VIVILLON));

    expect(giver && isGiver(giver)).toBe(true);
    expect(isGiver(createOwnedPokemon(VIVILLON))).toBe(false);
    expect(isGiver(createOwnedPokemon(CHARIZARD))).toBe(false);
  });
});
