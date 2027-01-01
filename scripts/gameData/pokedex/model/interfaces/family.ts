export interface Family {
  /** The id of the Pokémon that all others of the family evolve from. Nothing for that one itself. */
  firstStage?: number;
  evolves: boolean;
}
