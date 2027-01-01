import type { BossSetup } from "../../../bossFights/model/interfaces/bossSetup";
import type { OwnedPokemon } from "../../../game/save/model/interfaces/ownedPokemon";
import type { TeamRules } from "./teamRules";

/** A boss that a team is wanted for. */
export interface BossTask extends BossSetup {
  /** Everyone the player could send right now. */
  pokemon: readonly OwnedPokemon[];
  rules: TeamRules;
  /** How many Pokémon the team has at least, if not the usual four. It gets fewer only when the player hasn't got more that fit together. */
  fewest?: number;
  /** The game's team of six when missing. */
  most?: number;
}
