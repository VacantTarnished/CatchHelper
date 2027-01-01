import { describe, expect, it } from "vitest";
import type { Fighter } from "../../../../src/fights/model/interfaces/fighter";
import type { Theme } from "../../../../src/game/data/model/interfaces/theme";
import { getEntryAt } from "../../../../src/lists/entryAt";
import { FloorOpponents } from "../../../../src/underground/logic/floors/floorOpponents";
import { GARCHOMP, MAGIKARP, PIKACHU } from "../../madeUp/pokemonIds";

const THEME: Theme = { key: "made-up", opponents: [MAGIKARP, PIKACHU], guards: [GARCHOMP] };

function getOnlyOne(alone: readonly Fighter[]): Fighter {
  expect(alone).toHaveLength(1);

  return getEntryAt(alone, 0);
}

describe("FloorOpponents", () => {
  it("has the wild Pokémon and the guards of the theme, each alone", () => {
    const opponents: FloorOpponents = new FloorOpponents(THEME);

    expect(opponents.getWild(1, 0).size).toBe(2);
    expect(getOnlyOne(opponents.getWild(1, 0).get(1)).sources.species.id).toBe(PIKACHU);
    expect(opponents.getGuards(10).size).toBe(1);
    expect(getOnlyOne(opponents.getGuards(10).get(0)).sources.species.id).toBe(GARCHOMP);
  });

  it("gives guards twice the stats, and the rank and level of exactly their floor", () => {
    const opponents: FloorOpponents = new FloorOpponents(THEME);
    const early: Fighter = getOnlyOne(opponents.getGuards(50).get(0));
    const late: Fighter = getOnlyOne(opponents.getGuards(400).get(0));

    expect(early.sources).toMatchObject({ level: 64, rank: 0, shinyBonus: 1 });
    // On floor 400 everyone has grown by half, too.
    expect(late.sources).toMatchObject({ level: 100, rank: 5, shinyBonus: 2 });
  });

  it("takes the wild ones of five floors in a row from the floor in the middle", () => {
    const opponents: FloorOpponents = new FloorOpponents(THEME);
    const levels: number[] = [1, 5, 6, 48, 50, 101].map(
      (floor: number) => getOnlyOne(opponents.getWild(floor, 0).get(0)).sources.level,
    );

    expect(levels).toEqual([31, 31, 35, 63, 63, 100]);
    expect(getOnlyOne(opponents.getWild(400, 5).get(0)).sources).toMatchObject({ rank: 5, shinyBonus: 0.48 });
  });

  it("gives the same object wherever the opponents are equally strong, because a fight remembers it", () => {
    const opponents: FloorOpponents = new FloorOpponents(THEME);

    expect(opponents.getWild(120, 1).get(0)).toBe(opponents.getWild(340, 1).get(0));
    expect(opponents.getWild(120, 1).get(0)).not.toBe(opponents.getWild(120, 2).get(0));
    expect(opponents.getGuards(110).get(0)).toBe(opponents.getGuards(140).get(0));
    expect(opponents.getGuards(110).get(0)).not.toBe(opponents.getGuards(150).get(0));
  });
});
