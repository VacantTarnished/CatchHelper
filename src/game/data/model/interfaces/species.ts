/** A Pokémon or one of its forms, as the game's own data describes it. */
export interface Species {
  id: number;
  /** The Pokémon that a form belongs to. Missing when it is no form. */
  base?: number;
  /** Positions in the type chart. */
  types: readonly number[];
  /** Base values of HP, attack, defense, special attack, special defense and speed. */
  stats: readonly number[];
  /**
   * Every attack is two numbers in a row, from the lowest level up: the level at which it is learned and its place in `MOVES`. That keeps the file small.
   */
  attacks: readonly number[];
  /** The same with places in `STATUS_MOVES`. Missing when it learns none. */
  statusMoves?: readonly number[];
  /** Of each group a team holds only one, such as one mega. Most Pokémon have none. */
  group?: string;
  /** Whether it is a legendary or mythical one. Missing when it isn't. */
  legendary?: boolean;
  /**
   * The Pokémon that its family begins with, which is everyone who evolves from it. Missing when it is that one itself. Not the same as
   * `base`: most forms are a family of their own.
   */
  firstStage?: number;
  /** Whether it evolves into anything. Missing when it doesn't. */
  evolves?: boolean;
}
