import { RegionId } from "../../../src/game/data/model/enums/regionId.ts";
import type { Theme as ShippedTheme } from "../../../src/game/data/model/interfaces/theme.ts";
import type { Evolution } from "../pokedex/model/interfaces/evolution.ts";
import type { PokedexEntry } from "../pokedex/model/interfaces/pokedexEntry.ts";
import { GUARD_POOL } from "../rules/checkedRules.ts";
import type { Region } from "../rules/model/interfaces/region.ts";
import type { Theme } from "../rules/model/interfaces/theme.ts";
import type { IdRange } from "./model/types/idRange.ts";

/** For each theme the wild Pokémon and the guards that a player who has finished every region meets there. */
export function findOpponentsOfThemes(
  themes: readonly Theme[],
  pokedex: readonly PokedexEntry[],
  evolutions: ReadonlyMap<number, Evolution>,
  regions: readonly Region[],
): ShippedTheme[] {
  const everywhere: IdRange = getEverywhere(regions);
  // All guards come from the region that the Underground is in.
  const guardRegion: Region = findRegion(regions, RegionId.Sinnoh);

  return themes.map((theme: Theme) => ({
    key: theme.key,
    opponents: findOpponents(theme, pokedex, evolutions, everywhere).map(({ id }: PokedexEntry) => id),
    guards: getStrongest(findOpponents(theme, pokedex, evolutions, guardRegion)).map(({ id }: PokedexEntry) => id),
  }));
}

/** Everyone whom a player who has finished every region can meet as an ordinary opponent. */
export function findOpponentsOfAllRegions(
  pokedex: readonly PokedexEntry[],
  evolutions: ReadonlyMap<number, Evolution>,
  regions: readonly Region[],
): PokedexEntry[] {
  return findOrdinaryOpponents(pokedex, evolutions, getEverywhere(regions));
}

function getEverywhere(regions: readonly Region[]): IdRange {
  return { firstId: 1, lastId: Math.max(...regions.map(({ lastId }: Region) => lastId)) };
}

function findRegion(regions: readonly Region[], key: string): Region {
  const region: Region | undefined = regions.find((candidate: Region) => candidate.key === key);

  if (region === undefined) {
    throw new Error(`The region "${key}" is missing in the game's code.`);
  }

  return region;
}

/** The game's rule for who is met in a theme. */
function findOpponents(
  theme: Theme,
  pokedex: readonly PokedexEntry[],
  evolutions: ReadonlyMap<number, Evolution>,
  range: IdRange,
): PokedexEntry[] {
  const opponents: PokedexEntry[] = findOrdinaryOpponents(pokedex, evolutions, range).filter(
    ({ types }: PokedexEntry) => types.some((type: string) => theme.types.includes(type)),
  );

  if (opponents.length === 0) {
    throw new Error(`The theme "${theme.key}" has no opponents.`);
  }

  return opponents;
}

/** Everyone in these regions who doesn't evolve any further there, except legendary ones and babies. */
function findOrdinaryOpponents(
  pokedex: readonly PokedexEntry[],
  evolutions: ReadonlyMap<number, Evolution>,
  { firstId, lastId }: IdRange,
): PokedexEntry[] {
  const evolving: Set<number> = new Set(
    [...evolutions]
      .filter(([to, { ended }]: [number, Evolution]) => to <= lastId && !ended)
      .map(([, { fromPokemonId }]: [number, Evolution]) => fromPokemonId),
  );

  return pokedex.filter(
    ({ id, legendary, baby }: PokedexEntry) =>
      id >= firstId && id <= lastId && !legendary && !baby && !evolving.has(id),
  );
}

function getStrongest(opponents: readonly PokedexEntry[]): PokedexEntry[] {
  const addUpStats: (entry: PokedexEntry) => number = ({ stats }: PokedexEntry) =>
    stats.reduce((sum: number, stat: number) => sum + stat, 0);

  return [...opponents]
    .sort((one: PokedexEntry, other: PokedexEntry) => addUpStats(other) - addUpStats(one))
    .slice(0, GUARD_POOL);
}
