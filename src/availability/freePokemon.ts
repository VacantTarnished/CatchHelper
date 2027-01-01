import { areSameArceus } from "../game/arceus/arceusForms";
import type { Expedition } from "../game/save/model/interfaces/expedition";
import type { OwnedPokemon } from "../game/save/model/interfaces/ownedPokemon";
import type { FightSave } from "../game/save/model/interfaces/fightSave";
import { mayFightIn } from "./linkedRegions";

/**
 * Everyone the player has at hand for a fight.
 * A team of the Underground is away until the player collects it, however its expedition stands.
 *
 * The others need no rule here: the game takes those in the day care and in a trade out of the list of owned ones, and never puts a friend's into it.
 * So it does with those on an expedition, but a save can have one in both places, which the game only puts right when the expedition is collected.
 *
 * Of Arceus the player can own every form, but the game counts them as one: while any of them is away, none of them can fight.
 *
 * `region` is where the fight is. It is left out for a fight that is in no region.
 */
export function getFreePokemon(
  { pokemon, underground, linkedRegion }: Pick<FightSave, "pokemon" | "underground" | "linkedRegion">,
  region?: string,
): OwnedPokemon[] {
  const { expeditions }: FightSave["underground"] = underground;
  const away: Set<string> = new Set(expeditions.flatMap(({ uids }: Pick<Expedition, "uids">) => uids));
  const membersAway: OwnedPokemon[] = expeditions.flatMap(({ members }: Pick<Expedition, "members">) => members);

  return pokemon.filter(
    (one: OwnedPokemon) =>
      !away.has(one.uid) &&
      !membersAway.some((other: OwnedPokemon) => areSameArceus(one, other)) &&
      (region === undefined || mayFightIn(region, one.homeRegion, linkedRegion)),
  );
}
