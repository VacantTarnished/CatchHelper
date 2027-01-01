/** The addresses of the scripts that the start of the game names. */
export interface GameScripts {
  /** The one with the game's numbers and rules. */
  bundle: string;
  /** All of them, the bundle too, sorted. */
  all: readonly string[];
}
