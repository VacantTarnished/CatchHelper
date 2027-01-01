import { MOVES, REGIONS, RULES, SPECIES, STATUS_MOVES } from "../data/gameData";
import { RegionId } from "../data/model/enums/regionId";
import type { Move } from "../data/model/interfaces/move";
import type { Region } from "../data/model/interfaces/region";
import type { Species } from "../data/model/interfaces/species";
import type { StatusMove } from "../data/model/interfaces/statusMove";
import type { Taste } from "../stats/model/interfaces/taste";
import type { ShinyBonuses } from "../stats/model/types/shinyBonuses";
import { getShinyBonus } from "../stats/shinyBonus";
import type { OwnedPokemon } from "./model/interfaces/ownedPokemon";
import type { Fields } from "./model/types/fields";
import type { SavedValue } from "./model/types/savedValue";
import { toCount, toFields, toNumber, toOptionalText, toTexts } from "./savedValues";

/** The return to Kanto after Johto has a name of its own, but belongs to Johto. */
const SECOND_VISITS: ReadonlyMap<string, string> = new Map([["kanto2", RegionId.Johto]]);
const LOWEST_LEVEL: number = 1;
const MOVE_KEYS: ReadonlySet<string> = new Set([
  ...MOVES.map(({ key }: Move) => key),
  ...STATUS_MOVES.map(({ key }: StatusMove) => key),
]);

/** Checks one Pokémon of the save, given under the names of the plain form. Returns nothing when it isn't understood. */
export function toOwnedPokemon(fields: Fields | undefined, bonuses: ShinyBonuses): OwnedPokemon | undefined {
  const uid: SavedValue = fields?.["uid"];
  const id: number | undefined = toNumber(fields?.["id"]);
  const species: Species | undefined = id === undefined ? undefined : SPECIES.get(id);
  const level: number | undefined = toNumber(fields?.["level"]);

  if (fields === undefined || typeof uid !== "string" || species === undefined || !isLevel(level)) {
    return undefined;
  }

  const shiny: boolean = fields["shiny"] === true;

  return {
    uid,
    species,
    level: Math.min(RULES.maxLevel, level),
    shownLevel: level,
    xp: toCount(fields["xp"]),
    rank: Math.min(RULES.maxRank, toCount(fields["rank"])),
    shiny,
    shinyBonus: shiny ? getShinyBonus(species, bonuses) : 0,
    taste: readTaste(toFields(fields["taste"])),
    homeRegion: readHomeRegion(fields["reg"]),
    switchedOffMoves: readSwitchedOffMoves(fields["ban"]),
  };
}

function isLevel(level: number | undefined): level is number {
  return level !== undefined && Number.isInteger(level) && level >= LOWEST_LEVEL;
}

function readTaste(taste: Fields | undefined): Taste {
  const raised: Map<string, number> = new Map();

  for (const [stat, amount] of Object.entries(toFields(taste?.["up"]) ?? {})) {
    raised.set(stat, typeof amount === "number" && Number.isFinite(amount) ? Math.max(0, amount) : 0);
  }

  return { raised, disliked: toOptionalText(taste?.["h"]) };
}

/** The game itself takes a Pokémon without a known region for one from the first region. */
function readHomeRegion(region: SavedValue): string {
  if (typeof region !== "string") {
    return RegionId.Kanto;
  }

  const name: string = SECOND_VISITS.get(region) ?? region;

  return REGIONS.some(({ key }: Region) => key === name) ? name : RegionId.Kanto;
}

/** Only those that do something in a fight, because no other matters to us. Most Pokémon have no such list. */
function readSwitchedOffMoves(ban: SavedValue): Set<string> {
  return new Set(toTexts(ban).filter((key: string) => MOVE_KEYS.has(key)));
}
