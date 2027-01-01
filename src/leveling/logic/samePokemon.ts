import type { OpenCard } from "../../game/screens/model/interfaces/openCard";
import type { ShownPokemon } from "../model/types/shownPokemon";

/**
 * Whether a card can still be that of the Pokémon that it showed a moment ago. The game makes a new card for another one, but nothing says
 * that it always will. A candy only raises the level. A higher rank lowers it, and is read as if it were another Pokémon.
 */
export function showsSamePokemon(now: OpenCard, before: ShownPokemon): boolean {
  return (
    now.speciesId === before.speciesId &&
    now.shiny === before.shiny &&
    now.rank === before.rank &&
    now.level >= before.level
  );
}
