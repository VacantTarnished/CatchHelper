import { describe, expect, it } from "vitest";
import { calculateArceusBonus } from "../../../../src/game/arceus/arceusBonus";
import { isArceus } from "../../../../src/game/arceus/arceusForms";
import { SPECIES } from "../../../../src/game/data/gameData";
import type { Species } from "../../../../src/game/data/model/interfaces/species";
import type { OwnedPokemon } from "../../../../src/game/save/model/interfaces/ownedPokemon";
import type { Save } from "../../../../src/game/save/model/interfaces/save";
import { createOwnedPokemon } from "../../madeUp/ownedPokemon";
import { ARCEUS, FIRE_ARCEUS, GARCHOMP, WATER_ARCEUS } from "../../madeUp/pokemonIds";
import { readMadeUpSave } from "../../madeUp/readMadeUpSave";

const HIGHEST: Partial<OwnedPokemon> = { rank: 5 };
const ALL_FORMS: readonly number[] = [...SPECIES.values()].filter(isArceus).map(({ id }: Species) => id);

function createForms(ids: readonly number[], changes: Partial<OwnedPokemon> = HIGHEST): OwnedPokemon[] {
  return ids.map((id: number) => createOwnedPokemon(id, changes));
}

describe("calculateArceusBonus", () => {
  it("adds a hundredth for each form at the highest rank, and a fifth for all 18", () => {
    expect(ALL_FORMS).toHaveLength(18);
    expect(calculateArceusBonus(createForms([ARCEUS, FIRE_ARCEUS]))).toBeCloseTo(0.02);
    expect(calculateArceusBonus(createForms(ALL_FORMS.slice(1)))).toBeCloseTo(0.17);
    expect(calculateArceusBonus(createForms(ALL_FORMS))).toBeCloseTo(0.2);
  });

  it("counts a form once, and none below the highest rank or of others", () => {
    const shiny: OwnedPokemon[] = createForms([FIRE_ARCEUS], { rank: 5, shiny: true });
    const others: OwnedPokemon[] = [...createForms([WATER_ARCEUS], { rank: 4 }), ...createForms([GARCHOMP])];

    expect(calculateArceusBonus([...createForms([FIRE_ARCEUS]), ...shiny, ...others])).toBeCloseTo(0.01);
  });
});

describe("the bonus in the save", () => {
  it("goes to every Arceus, also for a form that is on an expedition or in the day care", async () => {
    const save: Save = await readMadeUpSave(
      JSON.stringify({
        mons: [
          { uid: "plain", id: ARCEUS, level: 90 },
          { uid: "other", id: GARCHOMP, level: 90, rank: 5 },
        ],
        under: { slots: [{ team: ["away"], mons: [{ uid: "away", id: FIRE_ARCEUS, level: 90, rank: 5 }] }] },
        pension: { mons: [{ mon: { uid: "guest", id: WATER_ARCEUS, level: 90, rank: 5 } }] },
      }),
    );
    const [plain, other]: readonly OwnedPokemon[] = save.pokemon;

    expect(plain?.shinyBonus).toBeCloseTo(0.02);
    expect(other?.shinyBonus).toBe(0);
    expect(save.underground.expeditions[0]?.members[0]?.shinyBonus).toBeCloseTo(0.02);
  });
});
