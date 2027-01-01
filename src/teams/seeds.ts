import type { Seeds } from "../fights/model/interfaces/seeds";

/** For every search for a team. Always the same, so that the same Pokémon always lead to the same team. */
export const SEEDS_OF_SEARCH: Seeds = { fights: 1, opponents: 2 };

/** For measuring the few teams that the search for a fast one has left. In its own fights each of them had luck. */
export const SEED_OF_MEASURING: number = 3;

/** For finding out whether a team is worth switching attacks for. */
export const SEED_OF_SWITCHING: number = 4;
