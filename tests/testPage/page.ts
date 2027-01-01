import { createFromHtml, getOne, getOneOf } from "./elements.ts";
import { FIGHTS } from "./fights/fights.ts";
import type { DummyFight } from "./fights/model/interfaces/dummyFight.ts";
import { ColorScheme } from "./model/enums/colorScheme.ts";
import type { Labels } from "./model/types/labels.ts";
import { fillPokemonList } from "./pokemonCard/pokemonList.ts";
import { MOST_SLOTS, SAVE_KINDS } from "./saves/madeUpSaves.ts";
import {
  busySlots,
  chosenExpeditionsLeft,
  chosenLanguage,
  colors,
  fight,
  fightName,
  getFightTeam,
  getPokemonForFight,
  kind,
  LANGUAGES,
  letTimePass,
  putFirstSaveIntoStorage,
  record,
  savesByItself,
  slotCount,
  storeSave,
} from "./state.ts";
import { prepareOptions } from "./optionsPopup.ts";
import { preparePopupPlace } from "./popupPlace.ts";
import { openTeamPopup } from "./teamPopup.ts";
import { fillUnderground } from "./underground.ts";

/** The names of the screens with something in them. */
const UNDERGROUND: string = "underground";
const OWN_POKEMON: string = "team";
const COLORS: Labels = { [ColorScheme.Dark]: "Dark", [ColorScheme.Light]: "Light" };
const SLOT_COUNTS: Labels = Object.fromEntries(
  Array.from({ length: MOST_SLOTS }, (_: unknown, index: number) => [index + 1, String(index + 1)]),
);
const FIGHT_LABELS: Labels = {
  "": "Underground",
  ...Object.fromEntries([...FIGHTS].map(([name, { label }]: [string, DummyFight]) => [name, label])),
};
/** The game does it every 5 seconds. */
const SAVING_MILLISECONDS: number = 2000;
const SAVING_LABELS: Labels = { "": "Only what the player does", yes: "Every 2 seconds" };
const TOWER_TEAM_SIZE: number = 6;
const TOWER: string = "tower";

applyLanguage();
putFirstSaveIntoStorage();
applyColors();
fillTestBar();
startSavingByItself();
prepareScreens();
addFight();
preparePopupPlace();
prepareOptions();
openScreen(fight?.screen ?? UNDERGROUND);

/** The page starts in English, and the game corrects that when it starts. It loads anew for another language. */
function applyLanguage(): void {
  document.documentElement.lang = chosenLanguage;
}

/** The game marks only its light colors. */
function applyColors(): void {
  if (colors === ColorScheme.Light) {
    document.documentElement.dataset["theme"] = ColorScheme.Light;
  }
}

function fillTestBar(): void {
  fillSelect("save", SAVE_KINDS, kind);
  fillSelect("slots", SLOT_COUNTS, String(slotCount));
  fillSelect("fight", FIGHT_LABELS, fightName);
  fillSelect("autosave", SAVING_LABELS, savesByItself);
  fillSelect("theme", COLORS, colors);
  fillSelect("lang", LANGUAGES, chosenLanguage);

  getOneOf(HTMLInputElement, "#test-bar [name=busy]").value = busySlots.join();
  getOneOf(HTMLInputElement, "#test-bar [name=record]").value = String(record);
  getOneOf(HTMLInputElement, "#test-bar [name=left]").value = chosenExpeditionsLeft;

  const form: HTMLFormElement = getOneOf(HTMLFormElement, "#test-bar form");
  form.onchange = (): void => {
    form.submit();
  };
  getOne("#test-bar [data-other-fight]").onclick = openPopupOfOtherFight;
}

function startSavingByItself(): void {
  if (savesByItself !== "") {
    setInterval(letTimePass, SAVING_MILLISECONDS);
  }
}

function fillSelect(name: string, labels: Labels, value: string): void {
  const select: HTMLSelectElement = getOneOf(HTMLSelectElement, `#test-bar [name=${name}]`);
  select.append(...Object.entries(labels).map(([option, label]: [string, string]) => new Option(label, option)));
  select.value = value;
}

/** Every fight has the same popup. The number in the head makes sure that nobody takes it for a slot of the Underground. */
function openPopupOfOtherFight(): void {
  openTeamPopup({
    head: '<span class="evt-leg"></span><h2>Team 1 · Battle Tower</h2><span class="evt-meta"></span>',
    size: TOWER_TEAM_SIZE,
    team: getFightTeam(TOWER),
    getChoices: () => getPokemonForFight(TOWER),
    onChange: storeSave,
  });
}

/** Adds the screen with the sheet of the fight that was chosen. */
function addFight(): void {
  if (fight === undefined) {
    return;
  }

  const { screen, sheet, popupHead, notes = [""], size, ownPlaces, lent, teamKey }: DummyFight = fight;
  getOne("#tabs").append(createFromHtml(`<button data-screen="${screen}">Other fight</button>`));
  getOne("main").append(createFromHtml(`<section class="screen" id="screen-${screen}">${sheet}</section>`));
  prepareScreens();
  const getNote: () => string = prepareNotes(notes);
  getOne(`#screen-${screen} [data-opens-popup]`).onclick = (): void => {
    openTeamPopup({
      head: `${popupHead}<span class="evt-meta">${getNote()}</span>`,
      size,
      ownPlaces,
      lent,
      team: getFightTeam(teamKey),
      getChoices: () => getPokemonForFight(teamKey),
      canBorrow: true,
      onChange: storeSave,
    });
  };
}

/** Puts the first note on the sheet, and the next one at each click. Gives the one that is there. */
function prepareNotes(notes: readonly string[]): () => string {
  let shown: number = 0;
  const getNote: () => string = () => notes[shown % notes.length] ?? "";
  const place: HTMLElement | null = document.querySelector("[data-note]");
  const next: HTMLElement | null = document.querySelector("[data-next-note]");

  if (place !== null && next !== null) {
    place.innerHTML = getNote();
    next.onclick = (): void => {
      shown += 1;
      place.innerHTML = getNote();
    };
  }

  return getNote;
}

function prepareScreens(): void {
  for (const button of document.querySelectorAll<HTMLElement>("#tabs button")) {
    button.onclick = (): void => {
      openScreen(button.dataset["screen"] ?? "");
    };
  }
}

function openScreen(name: string): void {
  for (const element of document.querySelectorAll<HTMLElement>(".screen, #tabs button")) {
    element.classList.toggle("active", element.id === `screen-${name}` || element.dataset["screen"] === name);
  }

  // Like in the game, the content is only made when the screen is opened for the first time.
  if (name === UNDERGROUND && getOne("#ug-root").childElementCount === 0) {
    fillUnderground();
  }

  if (name === OWN_POKEMON) {
    fillPokemonList();
  }
}
