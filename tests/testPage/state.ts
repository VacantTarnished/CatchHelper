import names from "../../src/game/generated/names.json" with { type: "json" };
import { FIGHTS } from "./fights/fights.ts";
import type { DummyFight } from "./fights/model/interfaces/dummyFight.ts";
import { SECOND_SHIELD, SHIELD_TEAM_KEY } from "./fights/worldBoss.ts";
import { ColorScheme } from "./model/enums/colorScheme.ts";
import type { Labels } from "./model/types/labels.ts";
import {
  createPlainSave,
  createSaveText,
  getExpeditionsPerDay,
  getParisDay,
  HIGH_RECORD,
  MOST_SLOTS,
  packText,
  SAVE_KEY,
  SAVE_KINDS,
} from "./saves/madeUpSaves.ts";
import { SaveKind } from "./saves/model/enums/saveKind.ts";
import type { PlainSave } from "./saves/model/interfaces/plainSave.ts";
import type { SavedAttackDay } from "./saves/model/interfaces/savedAttackDay.ts";
import type { SavedExpedition } from "./saves/model/interfaces/savedExpedition.ts";
import type { SavedPokemon } from "./saves/model/interfaces/savedPokemon.ts";

// What the test page shows, and the player's save. The choice is in the address, so another one loads the page anew.

const choice: URLSearchParams = new URLSearchParams(location.search);

export const LANGUAGES: Labels = Object.fromEntries(names.languages.map((code: string) => [code, code]));
export const kind: SaveKind = getSaveKind(choice.get("save"));
export const slotCount: number = Number(choice.get("slots") ?? MOST_SLOTS);
export const perDay: number = getExpeditionsPerDay(slotCount);
export const colors: string = choice.get("theme") ?? ColorScheme.Dark;
/** The page starts in it. */
export const chosenLanguage: string = choice.get("lang") ?? "en";
export const busySlots: number[] = (choice.get("busy") ?? "").split(",").filter(Boolean).map(Number);
export const record: number = Number(choice.get("record") ?? HIGH_RECORD);
/** As it is in the address: empty as long as nobody has chosen a number. */
export const chosenExpeditionsLeft: string = choice.get("left") ?? "";
const expeditionsLeft: number = chosenExpeditionsLeft === "" ? perDay : Number(chosenExpeditionsLeft);
/** The fight outside of the Underground that the page starts with. */
export const fightName: string = choice.get("fight") ?? "";
export const fight: DummyFight | undefined = FIGHTS.get(fightName);
export const save: PlainSave = createPlainSave(kind, slotCount, new Date(), busySlots, record, expeditionsLeft);
/** Whether the page saves by itself again and again, as the game does. */
export const savesByItself: string = choice.get("autosave") ?? "";
/** The Pokémon that are picked but not sent yet, for each slot. */
export const picked: SavedPokemon[][] = Array.from({ length: slotCount }, () => []);
/** The teams for all other fights, by the name under which the game keeps them. */
const fightTeams: Record<string, SavedPokemon[]> = {};
export const chosenFloors: number[] = Array.from({ length: slotCount }, () => 1);

const themeNames: Map<string, string[]> = new Map(Object.entries(names.themes));
const pokemonNames: Map<string | number | undefined, (string | number)[]> = new Map(
  names.pokemon.map(([id, ...inEvery]: (string | number)[]) => [id, inEvery]),
);

function getSaveKind(name: string | null): SaveKind {
  return name !== null && name in SAVE_KINDS ? (name as SaveKind) : SaveKind.Many;
}

/** The game loads anew for another language. The tests only change this mark, and whatever is drawn after that is in the new one. */
export function getLanguage(): string {
  return document.documentElement.lang;
}

export function getThemeName(theme: string): string {
  return getInLanguage(themeNames.get(theme)) ?? theme;
}

/** The page only knows the names in the languages of the game, and shows them in English for any other. */
function getInLanguage(inEvery: readonly (string | number)[] | undefined): string | undefined {
  const language: string = getLanguage();
  const place: number = names.languages.indexOf(language in LANGUAGES ? language : "en");

  return inEvery?.[place]?.toString();
}

export function getName({ id }: SavedPokemon): string {
  return getInLanguage(pokemonNames.get(id)) ?? String(id);
}

export function putFirstSaveIntoStorage(): void {
  const text: string | null = createSaveText(kind, slotCount, new Date(), busySlots, record, expeditionsLeft);

  if (text === null) {
    localStorage.removeItem(SAVE_KEY);
  } else {
    localStorage.setItem(SAVE_KEY, text);
  }
}

/** The game keeps those who are picked in its save too, apart from the Underground's own part. */
export function storeSave(): void {
  const teams: Record<string, SavedPokemon[]> = {
    ...fightTeams,
    ...Object.fromEntries(picked.map((mons: SavedPokemon[], slot: number) => [`under:${slot}`, mons])),
  };
  save.eventTeams = Object.fromEntries(
    Object.entries(teams).map(([key, mons]: [string, SavedPokemon[]]) => [
      key,
      mons.map(({ uid }: SavedPokemon) => uid),
    ]),
  );
  localStorage.setItem(SAVE_KEY, kind === SaveKind.Packed ? packText(save) : JSON.stringify(save));
}

/** What is another one nearly every time the game saves by itself. No recommended team depends on it. */
export function letTimePass(): void {
  save.lastTick = Date.now();
  save.money = (save.money ?? 0) + 1;

  for (const pokemon of save.mons) {
    pokemon.xp += 1;
  }

  storeSave();
}

/** Those who may go into the Underground today and are in no team yet. */
export function getFreePokemon(): SavedPokemon[] {
  const usedToday: Record<string, number> = save.under.day === getParisDay(new Date()) ? save.under.used : {};
  const inTeams: Set<SavedPokemon> = new Set(picked.flat());

  return save.mons.filter((pokemon: SavedPokemon) => !(pokemon.uid in usedToday) && !inTeams.has(pokemon));
}

/** Those who are picked for another slot of the Underground, by that slot. */
export function getPickedElsewhere(slot: number): Map<SavedPokemon, number> {
  return new Map(
    picked.flatMap((team: SavedPokemon[], other: number) =>
      other === slot ? [] : team.map((pokemon: SavedPokemon): [SavedPokemon, number] => [pokemon, other]),
    ),
  );
}

export function getFightTeam(key: string): SavedPokemon[] {
  return (fightTeams[key] ??= []);
}

/**
 * Those who may go into any other fight. Whether they were in the Underground today doesn't matter there. Against each shield of the world boss
 * everyone goes once a day, where the game locks the others in its list and the test page leaves them out.
 */
export function getPokemonForFight(key: string): SavedPokemon[] {
  const attackDay: SavedAttackDay | undefined = fightName === SECOND_SHIELD ? save.wb?.s2 : save.wb;
  const resting: string[] = key === SHIELD_TEAM_KEY ? Object.keys(attackDay?.used ?? {}) : [];
  const unavailable: Set<string> = new Set([
    ...resting,
    ...[...save.under.slots.flatMap(({ mons }: SavedExpedition) => mons), ...getFightTeam(key)].map(
      ({ uid }: SavedPokemon) => uid,
    ),
  ]);

  return save.mons.filter(({ uid }: SavedPokemon) => !unavailable.has(uid));
}
