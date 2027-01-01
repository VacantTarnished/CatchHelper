import type { OwnedPokemon } from "./ownedPokemon";

/** Who is on an expedition, and how it began. */
export interface SentTeam {
  /** The key of its theme. */
  theme: string;
  team: readonly OwnedPokemon[];
  startFloor: number;
  /** Only to tell it from another expedition of the same three. */
  startedAt?: number;
}
