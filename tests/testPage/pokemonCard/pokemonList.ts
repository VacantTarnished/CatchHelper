import { createFromHtml, getOne } from "../elements.ts";
import type { SavedPokemon } from "../saves/model/interfaces/savedPokemon.ts";
import { getName, save } from "../state.ts";
import { openPokemonCard } from "./pokemonCard.ts";

const MOST_SHOWN: number = 60;

/** The player's Pokémon, each of which opens its card. This list is not made like the game's. */
export function fillPokemonList(): void {
  const list: HTMLElement = createFromHtml('<div class="own-pokemon"></div>');
  const shown: SavedPokemon[] = save.mons.slice(0, MOST_SHOWN);

  for (const pokemon of shown) {
    const button: HTMLElement = createFromHtml('<button type="button" data-opens-card></button>');
    button.textContent = describe(pokemon);
    button.onclick = (): void => {
      openPokemonCard(pokemon, shown);
    };
    list.append(button);
  }

  getOne("#screen-team").replaceChildren(createFromHtml("<h2>Team / PC</h2>"), list);
}

function describe(pokemon: SavedPokemon): string {
  const { shiny, level, rank = 0 }: SavedPokemon = pokemon;

  return `${shiny ? "Shiny " : ""}${getName(pokemon)}, level ${level}, rank ${rank}`;
}
