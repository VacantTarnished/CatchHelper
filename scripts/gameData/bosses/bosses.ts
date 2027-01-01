import type { AnyNode } from "acorn";
import type { PokedexEntry } from "../pokedex/model/interfaces/pokedexEntry.ts";
import { readCandyFactory } from "./candyFactory.ts";
import { readEliteLeagues } from "./eliteLeagues.ts";
import { readChapterMegaRaids } from "./chapterMegaRaids.ts";
import { readLegendaryMegaRaids } from "./legendaryMegaRaids.ts";
import { readLegendaryZones } from "./legendaryZones.ts";
import type { BossReader } from "./model/types/bossReader.ts";
import { readPokeblockFight } from "./pokeblockFight.ts";
import { readShinyRaids } from "./shinyRaids.ts";
import { readWorldBoss } from "./worldBoss.ts";

/** Under which name each kind of fight stands in the data file. Another kind of fight gets a reader of its own and a line here. */
const READERS: Readonly<Record<string, BossReader>> = {
  legendaryZones: readLegendaryZones,
  worldBoss: readWorldBoss,
  chapterMegaRaids: readChapterMegaRaids,
  legendaryMegaRaids: readLegendaryMegaRaids,
  pokeblockFight: readPokeblockFight,
  shinyRaids: readShinyRaids,
  candyFactory: readCandyFactory,
  eliteLeagues: readEliteLeagues,
};

export function readBosses(
  game: AnyNode,
  types: readonly string[],
  ordinary: readonly PokedexEntry[],
): Readonly<Record<string, object>> {
  return Object.fromEntries(
    Object.entries(READERS).map(([name, read]: [string, BossReader]) => [name, read(game, types, ordinary)]),
  );
}
