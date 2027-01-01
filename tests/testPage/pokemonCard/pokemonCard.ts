import names from "../../../src/game/generated/names.json" with { type: "json" };
import { createFromHtml, getOne, getOneOf } from "../elements.ts";
import { closePopup, showPopup } from "../popupPlace.ts";
import type { SavedPokemon } from "../saves/model/interfaces/savedPokemon.ts";
import { getLanguage, getName, save, storeSave } from "../state.ts";
import { CANDIES, canUseBag, getCap, getXpOfLevel, HIGHEST_LEVEL, useCandy } from "./levelRules.ts";
import type { DummyCandy } from "./model/interfaces/dummyCandy.ts";

/** How often the game writes the numbers of the card anew, also when they are the same. */
const REFRESH_MILLISECONDS: number = 500;
/** How long the level takes to count up after a candy, while the save already has it. */
const LEVEL_UP_MILLISECONDS: number = 700;
const HIGHEST_RANK: number = 5;
/** How the game writes the ranks from 1 on. */
const RANK_NUMERALS: readonly string[] = ["I", "II", "III", "IV", "V"];
const STAT_FACTOR_OF_RANK: number = 1.15;
const LEVEL_AFTER_RANK_UP: number = 5;
/** Bulbasaur, for which gems are missing in every save. */
const WITHOUT_GEMS: number = 1;

const ARCEUS: number = 493;
/** The marks look like that of a rank. */
const FORMS_OF_ARCEUS: string = `<div class="dc-sec god-sec"><h4>Forms<span class="god-sum">
  <span class="rk-x">Stats +2 %</span> <span class="rk-x">Adapts</span></span></h4></div>`;

/** The game's card of a Pokémon, with those of its parts that the extension looks at or stands beside. */
export function openPokemonCard(pokemon: SavedPokemon, all: readonly SavedPokemon[]): void {
  const modal: HTMLElement = createFromHtml(`
    <div class="modal dexcard-modal mon-modal"><div class="modal-body"><div class="dexcard v2 mon-card">
      <div class="dc-head"><h2>${getName(pokemon)}</h2><button type="button" class="dc-x">×</button></div>
      <div class="dc-top">
        <div class="dc-hero sprite"><div class="w"><img class="art" src="${getPicture(pokemon)}" alt=""></div></div>
        <div class="dc-id">
          <div class="genus">Pokémon</div>
          <div class="dc-facts">
            <div class="dc-fact">Level<b class="lvl"></b></div>
            <div class="dc-fact">HP<b class="hp-now"></b></div>
          </div>
        </div>
      </div>
      <div class="dc-sec dc-xp">
        <div class="xpbar big"><div></div><span></span></div>
        <div class="dc-candies"></div>
      </div>
      <details class="dc-sec dc-fold"><summary><h4>Stats</h4><span class="dc-tot">${getRankMark(pokemon)}</span></summary>
        <div class="stats-slot"><div class="statbars${pokemon.rank ? " ranked" : ""}">Attack, defense and speed</div></div></details>
      ${pokemon.id === ARCEUS ? FORMS_OF_ARCEUS : ""}
      <details class="dc-sec dc-fold"><summary><h4>History</h4></summary>Route 1</details>
      <div class="item-actions more-actions"></div>
    </div></div></div>`);
  const place: number = all.indexOf(pokemon);
  modal.append(
    ...createNeighborButton("prev", all[place - 1], all),
    ...createNeighborButton("next", all[place + 1], all),
  );
  getOne(".dc-x", modal).onclick = closePopup;

  for (const candy of CANDIES) {
    getOne(".dc-candies", modal).append(createCandyButton(pokemon, candy, modal));
  }

  showLevel(pokemon, modal);
  showXp(pokemon, modal);
  refresh(pokemon, all, modal);
  const refreshing: ReturnType<typeof setInterval> = setInterval(() => {
    refresh(pokemon, all, modal);
  }, REFRESH_MILLISECONDS);
  showPopup(modal, () => {
    clearInterval(refreshing);
  });
}

function getPicture({ id, shiny }: SavedPokemon): string {
  return `assets/pokemon/art/${shiny ? "shiny/" : ""}${id}.gif`;
}

/** The game has nothing there for a Pokémon without a rank. */
function getRankMark({ rank = 0 }: SavedPokemon): string {
  const factor: string = (STAT_FACTOR_OF_RANK ** rank).toFixed(2);

  return rank === 0 ? "" : ` <span class="rk-x">Rank ${RANK_NUMERALS[rank - 1] ?? ""} ×${factor}</span>`;
}

function createNeighborButton(
  side: string,
  neighbor: SavedPokemon | undefined,
  all: readonly SavedPokemon[],
): HTMLElement[] {
  if (neighbor === undefined) {
    return [];
  }

  const button: HTMLElement = createFromHtml(`<button type="button" class="dc-nav ${side}">${side}</button>`);
  button.onclick = (): void => {
    openPokemonCard(neighbor, all);
  };

  return [button];
}

function createCandyButton(pokemon: SavedPokemon, candy: DummyCandy, modal: HTMLElement): HTMLElement {
  const button: HTMLElement = createFromHtml(
    `<button type="button" class="dc-candy" data-candy="${candy.key}">
      <img src="assets/items/${candy.key}.png" alt=""><i></i><span>${getGain(candy)}</span>
    </button>`,
  );
  button.onclick = (): void => {
    if (pokemon.level < getCap(pokemon)) {
      useCandy(pokemon, candy);
      storeSave();
      showXp(pokemon, modal);
      setTimeout(() => {
        showLevel(pokemon, modal);
      }, LEVEL_UP_MILLISECONDS);
    }
  };

  return button;
}

function getGain({ xp }: DummyCandy): string {
  return xp === undefined ? "+1 Lv." : `+${xp / 1000}k`;
}

function showLevel({ level }: SavedPokemon, modal: HTMLElement): void {
  const text: string = names.bossLevel[names.languages.indexOf(getLanguage())] ?? "";
  getOne(".lvl", modal).textContent = text.replace("{n}", String(level));
}

function showXp(pokemon: SavedPokemon, modal: HTMLElement): void {
  getOne(".xpbar > span", modal).textContent = getXpText(pokemon);
}

function getXpText(pokemon: SavedPokemon): string {
  if (pokemon.level >= HIGHEST_LEVEL) {
    return "Max level";
  }

  if (pokemon.level >= getCap(pokemon)) {
    return `Cap Lv. ${getCap(pokemon)}: next badge needed`;
  }

  const language: string = getLanguage();

  return `XP ${pokemon.xp.toLocaleString(language)} / ${getXpOfLevel(pokemon).toLocaleString(language)}`;
}

function refresh(pokemon: SavedPokemon, all: readonly SavedPokemon[], modal: HTMLElement): void {
  getOne(".hp-now", modal).textContent = "120/120";

  for (const { key } of CANDIES) {
    const count: number = save.items[key] ?? 0;
    const button: HTMLButtonElement = getOneOf(HTMLButtonElement, `[data-candy="${key}"]`, modal);
    getOne("i", button).textContent = String(count);
    button.disabled = count <= 0 || !canUseBag(pokemon);
  }

  refreshRankUp(pokemon, all, modal);
}

/** The button comes as soon as the Pokémon has the highest level. */
function refreshRankUp(pokemon: SavedPokemon, all: readonly SavedPokemon[], modal: HTMLElement): void {
  const actions: HTMLElement = getOne(".more-actions", modal);
  const { id, level, rank = 0 }: SavedPokemon = pokemon;

  if (level < HIGHEST_LEVEL || rank >= HIGHEST_RANK) {
    return;
  }

  if (actions.childElementCount === 0) {
    actions.append(
      createFromHtml('<button type="button" class="btn small gold rk-btn">Rank up</button>'),
      createFromHtml('<small class="muted rk-why" hidden></small>'),
    );
  }

  const button: HTMLButtonElement = getOneOf(HTMLButtonElement, ".rk-btn", actions);
  button.disabled = id === WITHOUT_GEMS;
  button.onclick = (): void => {
    Object.assign(pokemon, { rank: rank + 1, level: LEVEL_AFTER_RANK_UP, xp: 0 });
    storeSave();
    openPokemonCard(pokemon, all);
  };
  const reason: HTMLElement = getOne(".rk-why", actions);
  reason.hidden = !button.disabled;
  reason.textContent = button.disabled ? "Gems are missing" : "";
}
