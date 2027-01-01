import { compareHitsNeeded } from "../../fights/duel";
import { createTeamMember } from "../../fights/fighters";
import type { Fighter } from "../../fights/model/interfaces/fighter";
import type { FightKind } from "../../fights/model/interfaces/fightKind";
import { keepFirstForms } from "../../game/arceus/arceusForms";
import type { OwnedPokemon } from "../../game/save/model/interfaces/ownedPokemon";
import { sortByRating } from "../../lists/ratedOrder";

/**
 * Whichever form of Arceus is in the team, the game lets the one fight that does best against the opponent by its own measure. So only that
 * one of the plain and of the shiny forms can be recommended against a single boss.
 */
export function leaveOutUnusedForms(
  pokemon: readonly OwnedPokemon[],
  boss: Fighter,
  kind: FightKind,
): readonly OwnedPokemon[] {
  return keepFirstForms(pokemon, (forms: readonly OwnedPokemon[]) =>
    sortByRating(
      forms.map((form: OwnedPokemon) => [form, compareHitsNeeded(createTeamMember(form, kind), boss, kind)]),
    ),
  );
}
