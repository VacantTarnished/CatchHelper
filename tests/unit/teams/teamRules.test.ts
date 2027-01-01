import { describe, expect, it } from "vitest";
import type { OwnedPokemon } from "../../../src/game/save/model/interfaces/ownedPokemon";
import type { TeamMember } from "../../../src/teams/model/interfaces/teamMember";
import type { TeamRules } from "../../../src/teams/model/interfaces/teamRules";
import { canBeTogether, ELITE_RULES, getGroupKey, USUAL_RULES } from "../../../src/teams/teamRules";
import { createOwnedPokemon } from "../madeUp/ownedPokemon";
import {
  GARCHOMP,
  KYUREM,
  MEGA_BLASTOISE,
  MEGA_CHARIZARD_X,
  RAYQUAZA,
  RESHIRAM,
  SNORLAX,
  WHITE_KYUREM,
} from "../madeUp/pokemonIds";

function areAllowed(one: OwnedPokemon, other: OwnedPokemon, rules: TeamRules): boolean {
  return canBeTogether(toMember(one), toMember(other), rules);
}

function toMember(pokemon: OwnedPokemon): TeamMember {
  return { pokemon, group: getGroupKey(pokemon) };
}

describe("canBeTogether", () => {
  it.each([USUAL_RULES, ELITE_RULES])(
    "never allows two of the same, two megas or a fusion with its part",
    (rules: TeamRules) => {
      expect(areAllowed(createOwnedPokemon(SNORLAX), createOwnedPokemon(SNORLAX), rules)).toBe(false);
      expect(areAllowed(createOwnedPokemon(MEGA_BLASTOISE), createOwnedPokemon(MEGA_CHARIZARD_X), rules)).toBe(false);
      expect(areAllowed(createOwnedPokemon(WHITE_KYUREM), createOwnedPokemon(RESHIRAM), rules)).toBe(false);
      expect(areAllowed(createOwnedPokemon(WHITE_KYUREM), createOwnedPokemon(KYUREM), rules)).toBe(false);
      expect(areAllowed(createOwnedPokemon(SNORLAX), createOwnedPokemon(GARCHOMP), rules)).toBe(true);
    },
  );

  it("allows a shiny twin and several legendaries only outside the Elite tiers", () => {
    const twins: [OwnedPokemon, OwnedPokemon] = [
      createOwnedPokemon(SNORLAX),
      createOwnedPokemon(SNORLAX, { shiny: true }),
    ];
    const legendaries: [OwnedPokemon, OwnedPokemon] = [createOwnedPokemon(RAYQUAZA), createOwnedPokemon(RESHIRAM)];

    expect(areAllowed(...twins, USUAL_RULES)).toBe(true);
    expect(areAllowed(...twins, ELITE_RULES)).toBe(false);
    expect(areAllowed(...legendaries, USUAL_RULES)).toBe(true);
    expect(areAllowed(...legendaries, ELITE_RULES)).toBe(false);
  });
});
