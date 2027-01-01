import type { OwnedPokemon } from "../game/save/model/interfaces/ownedPokemon";
import { PickState } from "./model/enums/pickState";
import { describeTraits } from "./traits";

/**
 * Compares a recommended team with the one that the player is putting together, and says for each of its members how it stands. A copy
 * that is equal to a recommended one is as good as that one. Every other Pokémon stands for one of those that are missing, because it
 * takes a place from one of them.
 * It is looked up among all that the player owns, because the game also lets those be picked who can't go right now.
 */
export function compareTeam(
  team: readonly OwnedPokemon[],
  pickedUids: readonly string[],
  owned: readonly OwnedPokemon[],
): PickState[] {
  const picked: OwnedPokemon[] = owned.filter(({ uid }: OwnedPokemon) => pickedUids.includes(uid));
  const pickedTraits: Set<string> = new Set(picked.map(describeTraits));
  const recommendedTraits: Set<string> = new Set(team.map(describeTraits));
  const missing: OwnedPokemon[] = team.filter((member: OwnedPokemon) => !pickedTraits.has(describeTraits(member)));
  // No team holds two equal ones, so each of these stands for one that is picked.
  const followedCount: number = team.length - missing.length;
  const knownOthers: OwnedPokemon[] = picked.filter(
    (pokemon: OwnedPokemon) => !recommendedTraits.has(describeTraits(pokemon)),
  );
  const replaced: Set<OwnedPokemon> = findReplaced(missing, knownOthers, pickedUids.length - followedCount);

  return team.map((member: OwnedPokemon) => {
    if (replaced.has(member)) {
      return PickState.Replaced;
    }

    return missing.includes(member) ? PickState.Missing : PickState.Followed;
  });
}

/**
 * First those of whom a copy is picked that is shiny or plain just like them, then those of whom any other copy
 * is picked, and then the first ones in the list for the others that are left. Each step looks at all picks
 * before the next one, so their order has no part in it. The count can be higher than the number of known ones:
 * it also has whoever was caught after the last look at the save, and the second one of two equal copies.
 */
function findReplaced(
  missing: readonly OwnedPokemon[],
  knownOthers: readonly OwnedPokemon[],
  otherCount: number,
): Set<OwnedPokemon> {
  const replaced: Set<OwnedPokemon> = new Set();
  const withoutTwin: OwnedPokemon[] = replaceCopies(knownOthers, missing, replaced, isSameKind);
  replaceCopies(withoutTwin, missing, replaced, isSameSpecies);

  const stillMissing: OwnedPokemon[] = missing.filter((member: OwnedPokemon) => !replaced.has(member));

  // Never less than 0, because each one that is replaced by now stands for one of the known others, and those are all counted.
  for (const member of stillMissing.slice(0, otherCount - replaced.size)) {
    replaced.add(member);
  }

  return replaced;
}

/** Lets each of the picked ones stand for a missing copy of it, and gives those for whom there is none. */
function replaceCopies(
  picked: readonly OwnedPokemon[],
  missing: readonly OwnedPokemon[],
  replaced: Set<OwnedPokemon>,
  isCopy: (one: OwnedPokemon, other: OwnedPokemon) => boolean,
): OwnedPokemon[] {
  const left: OwnedPokemon[] = [];

  for (const pokemon of picked) {
    const copy: OwnedPokemon | undefined = missing.find(
      (member: OwnedPokemon) => !replaced.has(member) && isCopy(member, pokemon),
    );

    if (copy === undefined) {
      left.push(pokemon);
    } else {
      replaced.add(copy);
    }
  }

  return left;
}

/** A team can hold a shiny one and a plain one of the same species. */
function isSameKind(one: OwnedPokemon, other: OwnedPokemon): boolean {
  return isSameSpecies(one, other) && one.shiny === other.shiny;
}

function isSameSpecies(one: OwnedPokemon, other: OwnedPokemon): boolean {
  return one.species.id === other.species.id;
}
