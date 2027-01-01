import type { OwnedPokemon } from "../../../game/save/model/interfaces/ownedPokemon";
import type { SwitchKind } from "../enums/switchKind";

/** What to switch for one member of a team. */
export interface SwitchAdvice {
  pokemon: OwnedPokemon;
  kind: SwitchKind;
  /** The keys of the moves that it is about, those that give a condition first. */
  moves: readonly string[];
}
