import type { OwnedPokemon } from "../../../game/save/model/interfaces/ownedPokemon";

/** A Pokémon as the rules for teams see it. */
export interface TeamMember {
  pokemon: Pick<OwnedPokemon, "species" | "shiny">;
  /** Of each group a team holds only one (`getGroupKey`). */
  group: string;
}
