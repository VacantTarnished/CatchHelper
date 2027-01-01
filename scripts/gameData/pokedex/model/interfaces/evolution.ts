export interface Evolution {
  fromPokemonId: number;
  level: number;
  /** The game doesn't offer it anymore, but the later stage still takes over the moves of the earlier one. */
  ended: boolean;
}
