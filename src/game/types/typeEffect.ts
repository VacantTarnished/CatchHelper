import { TYPE_CHART } from "../data/gameData";

/** Struggle has no type, so no type is weak or strong against it. */
export const TYPELESS: number = TYPE_CHART.length;

/** How well an attack of this type does against a Pokémon of these types. */
export function calculateEffect(attackingType: number, types: readonly number[]): number {
  return types.reduce((product: number, type: number) => product * (TYPE_CHART[attackingType]?.[type] ?? 1), 1);
}
