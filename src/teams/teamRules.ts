import { KEPT_APART } from "../game/data/gameData";
import type { OwnedPokemon } from "../game/save/model/interfaces/ownedPokemon";
import type { TeamMember } from "./model/interfaces/teamMember";
import type { TeamRules } from "./model/interfaces/teamRules";

/** What holds in most fights of the game. */
export const USUAL_RULES: TeamRules = { onePerSpecies: false, oneLegendary: false };
/** What holds for the Elite tiers and the Legendary Mega Raids. */
export const ELITE_RULES: TeamRules = { onePerSpecies: true, oneLegendary: true };

/** A team can hold a Pokémon and its shiny twin, but not two of the same. */
export function getGroupKey(pokemon: Pick<OwnedPokemon, "species" | "shiny">): string {
  return pokemon.species.group ?? getCopyKey(pokemon);
}

/** The same for all copies of a Pokémon, which can still differ in level, rank, taste and switched-off attacks. */
export function getCopyKey({ species, shiny }: Pick<OwnedPokemon, "species" | "shiny">): string {
  return `${species.id} ${shiny ? "shiny" : "plain"}`;
}

/** The game's rule on who may stand in one team. Everything that puts a team together asks here. */
export function canBeTogether(one: TeamMember, other: TeamMember, rules: TeamRules = USUAL_RULES): boolean {
  const { species }: TeamMember["pokemon"] = one.pokemon;
  const { species: otherSpecies }: TeamMember["pokemon"] = other.pokemon;

  if (one.group === other.group || KEPT_APART.get(species.id)?.has(otherSpecies.id) === true) {
    return false;
  }

  if (rules.onePerSpecies && species.id === otherSpecies.id) {
    return false;
  }

  return !(rules.oneLegendary && species.legendary === true && otherSpecies.legendary === true);
}
