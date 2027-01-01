import type { SavedPokemon } from "../interfaces/savedPokemon.ts";

/** One Pokémon in the packed form. Its time is counted from the one in its uid. */
export type PackedPokemon = readonly [
  uid: string,
  id: number,
  level: number,
  xp: number,
  region: number,
  place: number,
  caughtAfter: number,
  others: Partial<Pick<SavedPokemon, "shiny" | "rank" | "taste" | "ban">>,
];
