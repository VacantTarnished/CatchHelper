import { describe, expect, it } from "vitest";
import { UNDERGROUND_FIGHT } from "../../../src/fights/fightKinds";
import { createOpponent, createTeamMember } from "../../../src/fights/fighters";
import type { Fighter } from "../../../src/fights/model/interfaces/fighter";
import type { WorkingMoves } from "../../../src/fights/model/interfaces/workingMoves";
import { findWorkingMoves } from "../../../src/fights/workingMoves";
import { createOwnedPokemon } from "../madeUp/ownedPokemon";
import { BUTTERFREE, HOOPA, SNORLAX, VENUSAUR } from "../madeUp/pokemonIds";

const LEVEL: number = 100;

function find(...ids: readonly number[]): WorkingMoves[] {
  return findWorkingMoves(
    createTeamMember(createOwnedPokemon(BUTTERFREE), UNDERGROUND_FIGHT),
    ids.map((id: number): Fighter => createOpponent({ id, level: LEVEL }, UNDERGROUND_FIGHT)),
    UNDERGROUND_FIGHT,
  );
}

describe("findWorkingMoves", () => {
  it("leaves out the attacks that the opponent is immune to, for each opponent on its own", () => {
    const [snorlax, hoopa]: WorkingMoves[] = find(SNORLAX, HOOPA);

    expect(snorlax?.attacks).toContain("tackle");
    expect(hoopa?.attacks).not.toContain("tackle");
    expect(hoopa?.attacks).toContain("gust");
  });

  it("leaves out the moves that would give the opponent a condition it can't get", () => {
    const [snorlax, venusaur]: WorkingMoves[] = find(SNORLAX, VENUSAUR);

    expect(snorlax?.statusMoves).toContain("poison-powder");
    expect(venusaur?.statusMoves).not.toContain("poison-powder");
    expect(venusaur?.statusMoves).toContain("sleep-powder");
  });
});
