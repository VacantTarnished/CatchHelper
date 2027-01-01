import type { Candidate } from "./candidate";

/** A Pokémon after the first look. */
export interface EstimatedPokemon extends Pick<Candidate, "pokemon" | "group"> {
  /** Only for comparing: higher is stronger. */
  estimate: number;
}
