import type { TeamEstimate } from "../../../estimates/model/types/teamEstimate";
import type { OwnedPokemon } from "../../../game/save/model/interfaces/ownedPokemon";
import type { ImprovementAdvice } from "./improvementAdvice";

/** What was worked out for the row. */
export interface RowContent {
  /** Whether the game could be read. If not, the row says so and nothing else. */
  readable: boolean;
  /** As in `OpenFight`. */
  places?: number;
  /**
   * Empty while it is worked out. Each member has the switches that it should fight with, which aren't always those that it has now.
   */
  team: readonly OwnedPokemon[];
  /** How well that team does. Missing until it is worked out, and where only the team is shown. */
  estimate?: TeamEstimate;
  /** Whether Pokémon to improve are looked for in this fight. Their place is there from the start. */
  improvable: boolean;
  /** Whom to improve. Missing until it is worked out. */
  advice?: ImprovementAdvice;
}
