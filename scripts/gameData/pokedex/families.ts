import type { Evolution } from "./model/interfaces/evolution.ts";
import type { Family } from "./model/interfaces/family.ts";
import type { PokedexEntry } from "./model/interfaces/pokedexEntry.ts";

/**
 * For every Pokémon the first stage of its family, whose members the day care feeds together, and whether it can still evolve. As in the
 * game, a form that doesn't evolve from anything is a family of its own, and a mega belongs to that of its Pokémon.
 */
export function findFamilies(
  pokedex: readonly PokedexEntry[],
  evolutions: ReadonlyMap<number, Evolution>,
): Map<number, Family> {
  const earlierStages: Map<number, number> = new Map(
    [...evolutions].map(([id, { fromPokemonId }]: [number, Evolution]) => [id, fromPokemonId]),
  );
  const evolving: Set<number> = new Set(
    [...evolutions.values()]
      .filter(({ ended }: Evolution) => !ended)
      .map(({ fromPokemonId }: Evolution) => fromPokemonId),
  );

  for (const [from, to] of listLaterStages(pokedex)) {
    evolving.add(from);

    if (!earlierStages.has(to)) {
      earlierStages.set(to, from);
    }
  }

  return new Map(
    pokedex.map(({ id, baseId, mega }: PokedexEntry) => [
      id,
      { firstStage: findFirstStage(id, mega ? baseId : id, earlierStages), evolves: evolving.has(id) },
    ]),
  );
}

function listLaterStages(pokedex: readonly PokedexEntry[]): [number, number][] {
  return pokedex.flatMap(({ id, laterStages }: PokedexEntry) =>
    laterStages.map((to: number): [number, number] => [id, to]),
  );
}

function findFirstStage(id: number, start: number, earlierStages: ReadonlyMap<number, number>): number | undefined {
  let stage: number = start;

  for (let earlier: number | undefined = start; earlier !== undefined; earlier = earlierStages.get(earlier)) {
    stage = earlier;
  }

  return stage === id ? undefined : stage;
}
