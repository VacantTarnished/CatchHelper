import data from "../../../src/game/generated/gameData.json" with { type: "json" };
import { save } from "../state.ts";
import type { SavedPokemon } from "../saves/model/interfaces/savedPokemon.ts";
import type { DummyCandy } from "./model/interfaces/dummyCandy.ts";

// What the game does with the XP of a Pokémon, written for the test page alone, so that the extension isn't tested against itself.

export const HIGHEST_LEVEL: number = 100;
const RARE_CANDY: string = "rare-candy";
/** The level caps of the two chapters in which a save of the test page has one. */
const CAPS: Readonly<Record<number, number>> = { 7: 70, 18: 46 };
const LINKED_REGION_FACTOR: number = 1.25;

export const CANDIES: readonly DummyCandy[] = [
  ...data.leveling.expCandies.map(({ key, xp }: { key: string; xp: number }) => ({ key, xp: xp * getRegionFactor() })),
  { key: RARE_CANDY },
];

function getRegionFactor(): number {
  return save.link === undefined ? 1 : LINKED_REGION_FACTOR;
}

export function getXpOfLevel({ level, rank = 0 }: SavedPokemon): number {
  const base: number = Math.floor(0.8 * level ** 2.4 + 10);
  const growth: number = level > 10 ? ((40 ** (1 / 13)) ** (1 / 8)) ** (level - 10) : 1;

  return Math.floor(base * growth * 3 * getRegionFactor() * 1.5 ** rank);
}

export function getCap({ reg }: SavedPokemon): number {
  const held: boolean = save.link === undefined || reg === save.link.to;

  return (held ? CAPS[save.adv.unlocked] : undefined) ?? HIGHEST_LEVEL;
}

/** Those of the other region have a bag of their own. */
export function canUseBag({ reg }: SavedPokemon): boolean {
  return save.link === undefined || reg === save.link.to;
}

export function useCandy(pokemon: SavedPokemon, { key, xp }: DummyCandy): void {
  const cap: number = getCap(pokemon);
  save.items[key] = (save.items[key] ?? 0) - 1;
  pokemon.xp += xp ?? getXpOfLevel(pokemon) - pokemon.xp;

  while (pokemon.level < cap && pokemon.xp >= getXpOfLevel(pokemon)) {
    pokemon.xp -= getXpOfLevel(pokemon);
    pokemon.level += 1;
  }

  if (pokemon.level >= cap) {
    pokemon.xp = pokemon.level === HIGHEST_LEVEL ? 0 : Math.min(pokemon.xp, getXpOfLevel(pokemon) - 1);
  }
}
