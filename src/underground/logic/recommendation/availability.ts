import { getFreePokemon } from "../../../availability/freePokemon";
import { areSameArceus, isArceus, keepFirstForms } from "../../../game/arceus/arceusForms";
import { FIRST_FLOOR, RULES } from "../../../game/data/gameData";
import { RegionId } from "../../../game/data/model/enums/regionId";
import type { Expedition } from "../../../game/save/model/interfaces/expedition";
import type { OwnedPokemon } from "../../../game/save/model/interfaces/ownedPokemon";
import type { Save } from "../../../game/save/model/interfaces/save";
import type { Underground } from "../../../game/save/model/interfaces/underground";
import { getEntryAt } from "../../../lists/entryAt";

/** The slots without an expedition, in the order in which the game shows them. */
export function getFreeSlots(underground: Underground): number[] {
  const taken: Set<number> = new Set(getSlotsOfExpeditions(underground).keys());

  return getAllSlots(underground).filter((slot: number) => !taken.has(slot));
}

function getAllSlots({ boughtSlots, expeditions }: Underground): number[] {
  const openSlots: number = RULES.freeSlots + Math.min(boughtSlots, RULES.expeditionsPerBoughtSlot.length);

  return Array.from({ length: Math.max(openSlots, expeditions.length) }, (_: unknown, slot: number) => slot);
}

/**
 * Which expedition the game shows in which slot.
 * One that names no slot, or one that isn't there or already taken, goes into the first that is left.
 */
export function getSlotsOfExpeditions(underground: Underground): Map<number, Expedition> {
  const slots: number[] = getAllSlots(underground);
  const placed: Map<number, Expedition> = new Map();
  const withoutPlace: Expedition[] = [];

  for (const expedition of underground.expeditions) {
    const { slot }: Expedition = expedition;

    if (slot === undefined || !slots.includes(slot) || placed.has(slot)) {
      withoutPlace.push(expedition);
    } else {
      placed.set(slot, expedition);
    }
  }

  const left: number[] = slots.filter((slot: number) => !placed.has(slot));

  for (const [index, expedition] of withoutPlace.entries()) {
    placed.set(getEntryAt(left, index), expedition);
  }

  return placed;
}

export function countExpeditionsLeft(underground: Underground, today: string): number {
  const perBoughtSlot: number[] = RULES.expeditionsPerBoughtSlot.slice(0, underground.boughtSlots);
  const perDay: number = perBoughtSlot.reduce((total: number, extra: number) => total + extra, RULES.expeditionsPerDay);
  const sentToday: number = isFromToday(underground, today) ? underground.sent : 0;

  return Math.max(0, perDay - sentToday);
}

/**
 * Whether the counts of the save hold for today. They also do when its day is later than ours: the game takes the time from
 * its server, and the clock of this computer can be behind.
 */
function isFromToday({ day }: Underground, today: string): boolean {
  return day !== undefined && day >= today;
}

/** The floors that the player can start a run on, from the lowest to the highest. */
export function getStartFloors({ record }: Pick<Underground, "record">): number[] {
  return [FIRST_FLOOR, ...RULES.startFloors.filter((floor: number) => record >= floor)];
}

/**
 * The game would let those go who fight right now, but takes them out of that fight. The player should not lose them there because of us.
 * The Underground is under Sinnoh, which matters for the rule about linked regions.
 */
export function getAvailablePokemon(save: Save, today: string): OwnedPokemon[] {
  const usedToday: ReadonlySet<string> = isFromToday(save.underground, today)
    ? save.underground.usedUids
    : new Set<string>();

  const wasUsed: (one: OwnedPokemon) => boolean = ({ uid }: OwnedPokemon) => usedToday.has(uid);
  // Only one form of Arceus can go each day. When that one is still away, none of them is free anyway.
  const arceusUsedToday: OwnedPokemon[] = save.pokemon.filter(
    (one: OwnedPokemon) => isArceus(one.species) && wasUsed(one),
  );

  const free: OwnedPokemon[] = getFreePokemon(save, RegionId.Sinnoh).filter(
    (one: OwnedPokemon) =>
      !wasUsed(one) &&
      !arceusUsedToday.some((other: OwnedPokemon) => areSameArceus(one, other)) &&
      !save.uidsInCandyFactory.has(one.uid) &&
      !save.uidsInFight.has(one.uid),
  );

  // Whichever form of Arceus goes, the game lets the one fight on each floor that does best there. And as soon as one has left, the others
  // can't go in another team. So only the strongest one is left to choose from.
  return keepFirstForms(free, sortStrongestFirst);
}

function sortStrongestFirst(forms: readonly OwnedPokemon[]): OwnedPokemon[] {
  return forms.toSorted((one: OwnedPokemon, other: OwnedPokemon) => other.rank - one.rank || other.level - one.level);
}
