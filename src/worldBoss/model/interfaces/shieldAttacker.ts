import type { OwnedPokemon } from "../../../game/save/model/interfaces/ownedPokemon";
import type { TeamMember } from "../../../teams/model/interfaces/teamMember";

/** One that could attack a shield of the world boss. */
export interface ShieldAttacker extends TeamMember {
  pokemon: OwnedPokemon;
  /** What the time of the attack goes by, and the damage too. It only serves for the choice and is never shown. */
  strength: number;
  /** Whether it has a type that does more damage to the second shield. */
  favored: boolean;
}
