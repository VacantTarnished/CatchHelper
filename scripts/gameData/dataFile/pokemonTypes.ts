import type { AnyNode } from "acorn";
import { toFields, toNumber } from "../gameCode/checkedConversions.ts";
import type { Fields } from "../gameCode/model/types/fields.ts";
import type { GameValue } from "../gameCode/model/types/gameValue.ts";
import { readAssignedValue } from "../gameCode/valueReader.ts";
import type { PokemonTypes } from "./model/interfaces/pokemonTypes.ts";

/** What the game leaves out of its chart. */
const USUAL_EFFECT: number = 1;

export function readPokemonTypes(game: AnyNode): PokemonTypes {
  const types: string[] = Object.keys(toFields(readAssignedValue(game, "TYPES"), "the types"));
  const chart: Fields = toFields(readAssignedValue(game, "TYPE_CHART"), "the type chart");
  const typeChart: number[][] = types.map((attacking: string) => {
    const row: Fields = toFields(chart[attacking], `the type chart of ${attacking}`);

    return types.map((defending: string) => {
      const effect: GameValue = row[defending];

      return effect === undefined ? USUAL_EFFECT : toNumber(effect, "the type chart");
    });
  });

  return { types, typeChart };
}

export function getIndexOfType(types: readonly string[], type: string): number {
  const index: number = types.indexOf(type);

  if (index < 0) {
    throw new Error(`The type "${type}" is not in the game's list of types.`);
  }

  return index;
}
