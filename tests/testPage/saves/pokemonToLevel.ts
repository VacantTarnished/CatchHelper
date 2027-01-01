import type { SavedPokemon } from "./model/interfaces/savedPokemon.ts";

/** One for every case that the card of a Pokémon can show. What isn't said here is as for every made-up Pokémon. */
export const POKEMON_TO_LEVEL: readonly Partial<SavedPokemon>[] = [
  // Garchomp, with a shiny Gible that could be in the day care for it.
  { id: 445, level: 62, xp: 1000 },
  { id: 443, level: 5, shiny: true },
  // Dragonite, two levels below the highest one, and a new one with the highest rank.
  { id: 149, level: 98, rank: 3 },
  { id: 147, level: 1, rank: 5 },
  // Eevee, which is shiny itself.
  { id: 133, level: 30, shiny: true },
  // Two Metagross that look the same on the card, and a third with other XP.
  { id: 376, level: 80 },
  { id: 376, level: 80 },
  { id: 376, level: 80, xp: 900_000 },
  // At the highest level: Pikachu still evolves, Raichu doesn't, Magikarp has a rank, and Bulbasaur can't rank up yet.
  { id: 25, level: 100 },
  { id: 26, level: 100 },
  { id: 129, level: 100, rank: 1 },
  { id: 1, level: 100 },
  // Chikorita, at home in the second region.
  { id: 152, level: 20, reg: "johto" },
  // Charmander, for which most levels are too cheap for a Rare Candy.
  { id: 4, level: 20, xp: 1993 },
];

/** Two Pikachu that differ only by their rank, on whose card the game shows no XP */
export const RANKED_TWINS: readonly Partial<SavedPokemon>[] = [
  { id: 25, level: 100 },
  { id: 25, level: 100, rank: 1 },
];
