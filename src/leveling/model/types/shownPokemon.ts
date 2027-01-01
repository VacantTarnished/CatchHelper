import type { OpenCard } from "../../../game/screens/model/interfaces/openCard";

/** What the card says about the Pokémon itself. It can be kept without holding on to the card. */
export type ShownPokemon = Pick<OpenCard, "speciesId" | "shiny" | "rank" | "level">;
