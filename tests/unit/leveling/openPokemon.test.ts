import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { MockInstance } from "vitest";
import type { OwnedPokemon } from "../../../src/game/save/model/interfaces/ownedPokemon";
import type { OpenCard } from "../../../src/game/screens/model/interfaces/openCard";
import { getXpToNextLevel } from "../../../src/leveling/logic/levelCosts";
import { findOpenPokemon, keepSameXp } from "../../../src/leveling/logic/openPokemon";
import { createOwnedPokemon } from "../madeUp/ownedPokemon";
import { PIKACHU, SNORLAX } from "../madeUp/pokemonIds";
import { createJourneyAfterKanto } from "./madeUp/journeys";

const LEVEL: number = 62;
const LEVEL_XP: number = getXpToNextLevel(LEVEL, 0, "kanto");

let log: MockInstance<typeof console.warn>;

beforeEach(() => {
  log = vi.spyOn(console, "warn").mockImplementation(() => undefined);
});

afterEach(() => {
  log.mockRestore();
});

function createCard(changes: Partial<OpenCard> = {}): OpenCard {
  return {
    element: {} as Element,
    candies: {} as Element,
    speciesId: PIKACHU,
    shiny: false,
    level: LEVEL,
    rank: 0,
    xp: { gained: 100, ofLevel: LEVEL_XP },
    canRankUp: false,
    ...changes,
  };
}

function createPikachu(changes: Partial<OwnedPokemon> = {}): OwnedPokemon {
  return createOwnedPokemon(PIKACHU, { level: LEVEL, xp: 100, ...changes });
}

function find(pokemon: readonly OwnedPokemon[], card: OpenCard = createCard()): OwnedPokemon[] {
  return findOpenPokemon(card, pokemon, createJourneyAfterKanto());
}

describe("findOpenPokemon", () => {
  it("finds the one that looks like the card in everything that it says", () => {
    const open: OwnedPokemon = createPikachu();
    const others: OwnedPokemon[] = [
      createPikachu({ shiny: true }),
      createPikachu({ level: LEVEL - 1 }),
      createPikachu({ rank: 1 }),
      createPikachu({ xp: 99 }),
      createOwnedPokemon(SNORLAX, { level: LEVEL, xp: 100 }),
    ];

    expect(find([...others, open])).toEqual([open]);
  });

  it("gives all that look the same", () => {
    const twins: OwnedPokemon[] = [createPikachu(), createPikachu()];

    expect(find(twins)).toEqual(twins);
  });

  it("goes by the XP of the level for the rank when the card names that in an unknown way", () => {
    const ranked: OwnedPokemon = createPikachu({ rank: 1 });
    const card: OpenCard = createCard({
      rank: undefined,
      xp: { gained: 100, ofLevel: getXpToNextLevel(LEVEL, 1, "kanto") },
    });

    expect(find([createPikachu(), ranked], card)).toEqual([ranked]);
  });

  it("gives everyone alike at the cap, where the card has no XP", () => {
    const twins: OwnedPokemon[] = [createPikachu({ xp: 0 }), createPikachu()];

    expect(find(twins, createCard({ xp: undefined }))).toEqual(twins);
  });

  it("gives nobody, and says so, when the game takes other XP for the level", () => {
    expect(find([createPikachu()], createCard({ xp: { gained: 100, ofLevel: LEVEL_XP + 1 } }))).toEqual([]);
    expect(log).toHaveBeenCalledOnce();
  });
});

describe("keepSameXp", () => {
  const low: OwnedPokemon = createPikachu({ xp: 5 });
  const high: OwnedPokemon = createPikachu({ xp: 500 });

  it("keeps those with the XP of the card", () => {
    expect(keepSameXp([low, high], { gained: 500, ofLevel: LEVEL_XP })).toEqual([high]);
  });

  it("keeps all when none has it, or when the card says nothing", () => {
    expect(keepSameXp([low, high], { gained: 700, ofLevel: LEVEL_XP })).toEqual([low, high]);
    expect(keepSameXp([low, high], undefined)).toEqual([low, high]);
  });
});
