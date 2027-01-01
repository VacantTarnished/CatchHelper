import type { FightKind } from "../../fights/model/interfaces/fightKind";
import type { OwnedPokemon } from "../../game/save/model/interfaces/ownedPokemon";
import { canStillEvolve, NO_RANK } from "../../game/stats/ranks";
import { getCopyKey } from "../../teams/teamRules";
import { compareUids } from "../../teams/uidOrder";

/**
 * Everyone who isn't as strong yet as they can get for this fight, as they would be then. Of several copies only the one that has come the
 * furthest, because the others would take more for the same.
 */
export function raiseAll(
  pokemon: readonly OwnedPokemon[],
  highest: Pick<FightKind, "highestLevel" | "highestRank">,
): OwnedPokemon[] {
  const allRaised: OwnedPokemon[] = [];

  for (const entry of chooseFurthestCopies(pokemon)) {
    const raised: OwnedPokemon = raise(entry, highest);

    if (raised.level > entry.level || raised.rank > entry.rank) {
      allRaised.push(raised);
    }
  }

  return allRaised;
}

function chooseFurthestCopies(pokemon: readonly OwnedPokemon[]): OwnedPokemon[] {
  const furthest: Map<string, OwnedPokemon> = new Map();
  const furthestFirst: OwnedPokemon[] = pokemon.toSorted(
    (one: OwnedPokemon, other: OwnedPokemon) =>
      other.rank - one.rank || other.level - one.level || compareUids(one, other),
  );

  for (const entry of furthestFirst) {
    const copy: string = getCopyKey(entry);
    furthest.set(copy, furthest.get(copy) ?? entry);
  }

  return [...furthest.values()];
}

function raise(
  pokemon: OwnedPokemon,
  { highestLevel, highestRank }: Pick<FightKind, "highestLevel" | "highestRank">,
): OwnedPokemon {
  const level: number = Math.max(pokemon.level, highestLevel);

  return {
    ...pokemon,
    level,
    shownLevel: Math.max(pokemon.shownLevel, level),
    rank: getHighestRankWithoutLoss(pokemon, highestRank),
  };
}

/**
 * What it evolves into would be the stronger one, so one that still can evolve is never told to get a rank. One that has a rank already can't
 * any more, so it may as well get a higher one.
 */
function getHighestRankWithoutLoss(pokemon: OwnedPokemon, highestRank: number): number {
  return canStillEvolve(pokemon) ? NO_RANK : Math.max(pokemon.rank, highestRank);
}

/** Below the raised one, everything on the way to it that would already be better than the Pokémon is now, the lowest rank first. */
export function listLowerRanks(pokemon: OwnedPokemon, raised: OwnedPokemon): OwnedPokemon[] {
  const lowestRank: number = pokemon.level < raised.level ? pokemon.rank : pokemon.rank + 1;

  return Array.from({ length: Math.max(0, raised.rank - lowestRank) }, (_: unknown, step: number) => ({
    ...raised,
    rank: lowestRank + step,
  }));
}
