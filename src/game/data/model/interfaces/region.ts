export interface Region {
  key: string;
  /** The first and last number of the region's Pokémon in the Pokédex. */
  firstId: number;
  lastId: number;
  /** The Pokémon that count for the bonus that shiny Pokémon get. */
  shinyIds: readonly number[];
}
