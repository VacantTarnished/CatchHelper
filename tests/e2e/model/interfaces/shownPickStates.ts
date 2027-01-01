/** How the recommendation is marked while the player picks. Nothing where it has the normal color. */
export interface ShownPickStates {
  start: string | undefined;
  /** One for each recommended Pokémon, in their order. */
  members: (string | undefined)[];
}
