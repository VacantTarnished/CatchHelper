import type { Species } from "../../../data/model/interfaces/species";
import type { Taste } from "./taste";

/** Everything about one Pokémon that decides how strong it is. */
export interface StatSources {
  species: Species;
  level: number;
  rank: number;
  /** 0.2 means that every stat is 20 percent higher. An Arceus can have such a bonus without being a shiny (`arceusBonus.ts`). */
  shinyBonus: number;
  taste: Taste;
}
