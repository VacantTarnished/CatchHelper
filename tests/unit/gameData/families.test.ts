import { describe, expect, it } from "vitest";
import { findFamilies } from "../../../scripts/gameData/pokedex/families";
import { addLaterForms } from "../../../scripts/gameData/pokedex/laterForms";
import type { Evolution } from "../../../scripts/gameData/pokedex/model/interfaces/evolution";
import type { Family } from "../../../scripts/gameData/pokedex/model/interfaces/family";
import type { PokedexEntry } from "../../../scripts/gameData/pokedex/model/interfaces/pokedexEntry";
import { makeUpPokemon } from "./madeUpPokemon";

const EVOLUTIONS: ReadonlyMap<number, Evolution> = new Map([
  [2, { fromPokemonId: 1, level: 10, ended: false }],
  [3, { fromPokemonId: 2, level: 20, ended: false }],
  [5, { fromPokemonId: 4, level: 20, ended: true }],
]);

function makeUp(id: number, changes: Partial<PokedexEntry> = {}): PokedexEntry {
  return { ...makeUpPokemon(id, []), ...changes };
}

function find(pokedex: readonly PokedexEntry[]): Record<number, Family> {
  return Object.fromEntries(findFamilies(pokedex, EVOLUTIONS));
}

describe("findFamilies", () => {
  it("leads every stage back to the first one", () => {
    expect(find([1, 2, 3].map((id: number) => makeUp(id)))).toEqual({
      1: { firstStage: undefined, evolves: true },
      2: { firstStage: 1, evolves: true },
      3: { firstStage: 1, evolves: false },
    });
  });

  it("counts a mega to the family of its Pokémon, and a form to one of its own", () => {
    const pokedex: PokedexEntry[] = [
      makeUp(70031, { baseId: 3, mega: true }),
      makeUp(101, { baseId: 1, laterStages: [201] }),
      makeUp(201, { baseId: 2 }),
    ];

    expect(find(pokedex)).toEqual({
      70031: { firstStage: 1, evolves: false },
      101: { firstStage: undefined, evolves: true },
      201: { firstStage: 101, evolves: false },
    });
  });

  it("keeps the family of an evolution that the game has ended, which can't be reached any more", () => {
    expect(find([makeUp(4), makeUp(5)])).toEqual({
      4: { firstStage: undefined, evolves: false },
      5: { firstStage: 4, evolves: false },
    });
  });
});

describe("addLaterForms", () => {
  it("adds the stages that the game adds when it starts", () => {
    const code: string = "t.EVOLUTIONS[1]=[...t.EVOLUTIONS[1]||[],{to:201,level:25}],";

    expect(addLaterForms([makeUp(1), makeUp(2)], code).map(({ laterStages }: PokedexEntry) => laterStages)).toEqual([
      [201],
      [],
    ]);
  });

  it("stops when the game has none any more", () => {
    expect(() => addLaterForms([makeUp(1)], "")).toThrow("no longer adds later stages");
  });
});
