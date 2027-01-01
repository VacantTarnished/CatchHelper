import type { OpenCard } from "../../game/screens/model/interfaces/openCard";
import type { ShownXp } from "../../game/screens/model/interfaces/shownXp";
import type { Journey } from "../../game/save/model/interfaces/journey";
import type { OwnedPokemon } from "../../game/save/model/interfaces/ownedPokemon";
import { logOnce } from "../../logging/logOnce";
import { getXpToNextLevel } from "./levelCosts";
import { findCurrentRegion } from "./story";

/**
 * Whose card is open. The game doesn't write into its page which Pokémon of the save that is, so all are given that look the same on
 * the card. When the card shows other XP for the level than we calculate, nobody is given, because then every number of ours is wrong.
 */
export function findOpenPokemon(
  { speciesId, shiny, level, rank, xp }: OpenCard,
  pokemon: readonly OwnedPokemon[],
  journey: Journey | undefined,
): OwnedPokemon[] {
  const alike: OwnedPokemon[] = pokemon
    .filter((one: OwnedPokemon) => one.species.id === speciesId && one.shiny === shiny && one.shownLevel === level)
    .filter((one: OwnedPokemon) => rank === undefined || one.rank === rank);

  if (xp === undefined || journey === undefined) {
    return alike;
  }

  const region: string = findCurrentRegion(journey);
  const withSameLevelXp: OwnedPokemon[] = alike.filter(
    (one: OwnedPokemon) => getXpToNextLevel(level, one.rank, region) === xp.ofLevel,
  );

  if (alike.length > 0 && withSameLevelXp.length === 0) {
    logOnce("A level takes other XP in the game than expected, so CatchHelper doesn't say how to level a Pokémon.");
  }

  return keepSameXp(withSameLevelXp, xp);
}

/** All of them when none has the XP of the card: one that is fighting has already gained more than the save knows. */
export function keepSameXp(candidates: OwnedPokemon[], xp: ShownXp | undefined): OwnedPokemon[] {
  const same: OwnedPokemon[] = candidates.filter((one: OwnedPokemon) => one.xp === xp?.gained);

  return same.length > 0 ? same : candidates;
}
