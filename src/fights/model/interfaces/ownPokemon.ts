import type { StatSources } from "../../../game/stats/model/interfaces/statSources";

/** What a fight has to know about a Pokémon of the player's team. Every `OwnedPokemon` fits. */
export interface OwnPokemon extends StatSources {
  shiny: boolean;
  switchedOffMoves: ReadonlySet<string>;
}
