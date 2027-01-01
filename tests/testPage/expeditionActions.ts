import { createExpedition } from "./saves/expeditions.ts";
import { getParisDay, THEMES } from "./saves/madeUpSaves.ts";
import type { PlainSave } from "./saves/model/interfaces/plainSave.ts";
import type { SavedExpedition } from "./saves/model/interfaces/savedExpedition.ts";
import type { SavedPokemon } from "./saves/model/interfaces/savedPokemon.ts";
import { chosenFloors, picked, save, storeSave } from "./state.ts";

// What the player can do with an expedition, and what the game changes in its save then.

export function getExpeditionIn(slot: number): SavedExpedition | undefined {
  return save.under.slots.find(({ bay }: SavedExpedition) => bay === slot);
}

/** The game takes the Pokémon out of the player's collection while they are away. */
export function startExpedition(slot: number): void {
  const { under }: PlainSave = save;
  const mons: SavedPokemon[] = picked[slot] ?? [];
  const team: string[] = mons.map(({ uid }: SavedPokemon) => uid);
  const today: string = getParisDay(new Date());
  const theme: string = under.next[slot] ?? "";

  if (under.day !== today) {
    Object.assign(under, { day: today, sent: 0, used: {} });
  }

  under.sent += 1;
  under.slots.push(createExpedition(slot, theme, mons, chosenFloors[slot] ?? 1, Date.now()));
  under.next[slot] = THEMES.find((candidate: string) => !Object.values(under.next).includes(candidate)) ?? theme;
  save.mons = save.mons.filter(({ uid }: SavedPokemon) => !team.includes(uid));
  for (const uid of team) {
    under.used[uid] = 1;
  }

  picked[slot] = [];
  storeSave();
}

/** The expedition stays in its slot, as one that has ended by itself does. */
export function recallExpedition(slot: number): void {
  const expedition: SavedExpedition | undefined = getExpeditionIn(slot);

  if (expedition !== undefined) {
    expedition.recalled = Date.now();
    storeSave();
  }
}

export function collectExpedition(slot: number): void {
  const { under }: PlainSave = save;
  const back: SavedPokemon[] = getExpeditionIn(slot)?.mons ?? [];

  save.mons.push(...back.filter(({ lent }: SavedPokemon) => lent === undefined));
  under.slots = under.slots.filter(({ bay }: SavedExpedition) => bay !== slot);
  storeSave();
}
