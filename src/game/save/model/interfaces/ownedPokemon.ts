import type { StatSources } from "../../../stats/model/interfaces/statSources";

/** One Pokémon that the player owns and has at hand. */
export interface OwnedPokemon extends StatSources {
  uid: string;
  shiny: boolean;
  /** As the save has it. The level for calculating is never above the highest that our formulas know. */
  shownLevel: number;
  /** What it has gained since its last level. */
  xp: number;
  homeRegion: string;
  /** The keys of the moves that the player has switched off. */
  switchedOffMoves: ReadonlySet<string>;
}
