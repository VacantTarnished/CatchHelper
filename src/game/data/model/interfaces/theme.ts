/** What kind of wild Pokémon an expedition meets. */
export interface Theme {
  key: string;
  /** The species that can appear on every floor. */
  opponents: readonly number[];
  /** Those that can wait on every tenth floor, with stats twice as high. */
  guards: readonly number[];
}
