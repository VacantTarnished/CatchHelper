import { logOnce } from "../../logging/logOnce";
import type { Portions } from "../../pacing/portions";
import { addArceusBonus, calculateArceusBonus } from "../arceus/arceusBonus";
import type { ShinyBonuses } from "../stats/model/types/shinyBonuses";
import { calculateShinyBonuses } from "../stats/shinyBonus";
import type { Expedition } from "./model/interfaces/expedition";
import type { OwnedPokemon } from "./model/interfaces/ownedPokemon";
import type { Save } from "./model/interfaces/save";
import type { Underground } from "./model/interfaces/underground";
import type { Fields } from "./model/types/fields";
import type { JsonValue } from "./model/types/jsonValue";
import type { SavedValue } from "./model/types/savedValue";
import { readExpeditions } from "./expeditions";
import { readJourney, readLinkedRegion } from "./journey";
import { toOwnedPokemon } from "./pokemon";
import { readUidsInFight } from "./runningFight";
import { toCount, toFields, toList, toNumber, toOptionalText, toTexts, toWholeNumber } from "./savedValues";
import { readUidsRestingFromFirstShield, readUidsRestingFromSecondShield, readWorldBossWeek } from "./worldBoss";

/** What the game takes when the save has no speed, or none that it understands. */
const SLOWEST_SPEED: number = 1;

const PACKED_FORMAT: number = 2;

// The positions in the list that a packed Pokémon is.
const PACKED_UID: number = 0;
const PACKED_ID: number = 1;
const PACKED_LEVEL: number = 2;
const PACKED_XP: number = 3;
const PACKED_REGION: number = 4;
const PACKED_REST: number = 7;
/** The same for an entry of the Pokédex, which is packed as well. */
const PACKED_DEX_SHINY: number = 3;

/** Two days in this form can be compared as texts. */
const DAY: RegExp = /^\d{4}-\d{2}-\d{2}$/;

/** Says what is wrong with the save as a whole, and never quotes from it. */
class UnreadableSaveError extends Error {}

/**
 * Reads the save in both of the game's forms. The save is not ours and can be anything, so every value is checked.
 * Returns nothing when the save as a whole is not understood, and logs why. A single Pokémon that isn't understood is left out.
 */
export async function readSave(text: string | null, portions: Portions): Promise<Save | undefined> {
  try {
    return await parseSave(text, portions);
  } catch (error) {
    if (error instanceof UnreadableSaveError) {
      logOnce(`The save can't be read: ${error.message}.`);

      return undefined;
    }

    throw error;
  }
}

async function parseSave(text: string | null, portions: Portions): Promise<Save> {
  const fields: Fields = parseFields(text);
  await portions.pauseWhenDue();
  const bonuses: ShinyBonuses = calculateShinyBonuses(readCaughtShinyIds(toFields(fields["dex"]) ?? {}));

  return withArceusBonus({
    pokemon: await readOwnedPokemon(fields, bonuses, portions),
    underground: readUnderground(fields["under"], bonuses),
    uidsInCandyFactory: readUidsInCandyFactory(fields["candy"]),
    uidsInFight: readUidsInFight(fields),
    uidsRestingFromFirstShield: readUidsRestingFromFirstShield(fields["wb"]),
    uidsRestingFromSecondShield: readUidsRestingFromSecondShield(fields["wb"]),
    worldBossWeek: readWorldBossWeek(fields["wb"]),
    speed: readSpeed(toFields(fields["adv"])?.["speed"]),
    linkedRegion: readLinkedRegion(fields),
    journey: readJourney(fields),
    items: readItems(toFields(fields["items"])),
    inDayCare: readGuests(fields["pension"], bonuses),
  });
}

/** Gives every Arceus the bonus for the forms that the player has. It comes last, because a form counts wherever it is, also on an expedition or in the day care. */
function withArceusBonus(save: Save): Save {
  const { pokemon, underground, inDayCare }: Save = save;
  const away: OwnedPokemon[] = underground.expeditions.flatMap(({ members }: Expedition) => members);
  const bonus: number = calculateArceusBonus([...pokemon, ...away, ...inDayCare]);

  if (bonus === 0) {
    return save;
  }

  const addBonus: (one: OwnedPokemon) => OwnedPokemon = (one: OwnedPokemon) => addArceusBonus(one, bonus);
  const expeditions: Expedition[] = underground.expeditions.map((expedition: Expedition) => ({
    ...expedition,
    members: expedition.members.map(addBonus),
    sentTeam: expedition.sentTeam && { ...expedition.sentTeam, team: expedition.sentTeam.team.map(addBonus) },
  }));

  return { ...save, pokemon: pokemon.map(addBonus), underground: { ...underground, expeditions } };
}

/** The game takes a text such as "4" for the number too. */
function readSpeed(value: SavedValue): number {
  const speed: number | undefined = toNumber(value);

  return speed !== undefined && speed > 0 ? speed : SLOWEST_SPEED;
}

/** Nothing for a bag that isn't understood, because an empty one would ask the player to buy everything. */
function readItems(items: Fields | undefined): Map<string, number> | undefined {
  if (items === undefined) {
    return undefined;
  }

  return new Map(Object.entries(items).map(([key, count]: [string, SavedValue]) => [key, toCount(count)]));
}

/** Only the guests that feed their family, so not those that support the day care. What else the day care holds is none of our business. */
function readGuests(dayCare: SavedValue, bonuses: ShinyBonuses): OwnedPokemon[] {
  return toList(toFields(dayCare)?.["mons"])
    .map(toFields)
    .filter((guest: Fields | undefined) => !supportsDayCare(guest))
    .map((guest: Fields | undefined) => toOwnedPokemon(toFields(guest?.["mon"]), bonuses))
    .filter((guest: OwnedPokemon | undefined) => guest !== undefined);
}

function supportsDayCare(guest: Fields | undefined): boolean {
  return Boolean(guest?.["sup"]);
}

function parseFields(text: string | null): Fields {
  if (text === null) {
    throw new UnreadableSaveError("there is none in the browser's storage");
  }

  const fields: Fields | undefined = toFields(parseJson(text));

  if (fields === undefined) {
    throw new UnreadableSaveError("it is not an object");
  }

  return fields;
}

function parseJson(text: string): JsonValue {
  try {
    return JSON.parse(text) as JsonValue;
  } catch {
    // The browser's own message is left out, because it quotes from the save.
    throw new UnreadableSaveError("it is not valid JSON");
  }
}

function readUnderground(value: SavedValue, bonuses: ShinyBonuses): Underground {
  const fields: Fields | undefined = toFields(value);
  const slots: SavedValue = fields?.["slots"];

  if (fields === undefined || !Array.isArray(slots)) {
    throw new UnreadableSaveError("the Underground or its list of expeditions is missing");
  }

  if (!isDayUnderstood(fields)) {
    throw new UnreadableSaveError("the Underground's day, used or sent has another shape");
  }

  return {
    day: toOptionalText(fields["day"]),
    sent: toCount(fields["sent"]),
    usedUids: new Set(Object.keys(toFields(fields["used"]) ?? {})),
    boughtSlots: toCount(fields["extra"]),
    record: Math.max(toCount(fields["top"]), toCount(fields["best"])),
    nextThemes: readNextThemes(toFields(fields["next"]) ?? {}),
    expeditions: readExpeditions(slots, bonuses),
  };
}

/**
 * Whether we can tell who went today. If not, we would recommend Pokémon that can't go. The game writes `null` for the
 * day of a new player, and any of the three can be missing.
 */
function isDayUnderstood(fields: Fields): boolean {
  const day: SavedValue = fields["day"];
  const dayUnderstood: boolean = day === undefined || day === null || (typeof day === "string" && DAY.test(day));
  const sent: SavedValue = fields["sent"] ?? 0;
  const used: SavedValue = fields["used"] ?? {};

  return dayUnderstood && toWholeNumber(sent) !== undefined && toFields(used) !== undefined;
}

function readNextThemes(next: Fields): Map<number, string> {
  const themes: Map<number, string> = new Map();

  for (const [slot, theme] of Object.entries(next)) {
    if (typeof theme === "string") {
      themes.set(Number(slot), theme);
    }
  }

  return themes;
}

async function readOwnedPokemon(fields: Fields, bonuses: ShinyBonuses, portions: Portions): Promise<OwnedPokemon[]> {
  const entries: (Fields | undefined)[] | undefined = await getPokemonFields(fields, portions);

  if (entries === undefined) {
    throw new UnreadableSaveError("its list of Pokémon is missing, or in a format that is not known");
  }

  const read: (OwnedPokemon | undefined)[] = await portions.map(entries, (entry: Fields | undefined) =>
    toOwnedPokemon(entry, bonuses),
  );
  const pokemon: OwnedPokemon[] = read.filter((entry: OwnedPokemon | undefined) => entry !== undefined);

  if (entries.length > 0 && pokemon.length === 0) {
    throw new UnreadableSaveError("none of its Pokémon is understood");
  }

  return pokemon;
}

/** The fields of every Pokémon under the names of the plain form, whichever form the save has. */
async function getPokemonFields(fields: Fields, portions: Portions): Promise<(Fields | undefined)[] | undefined> {
  const format: SavedValue = fields["fmt"];

  if (format === undefined) {
    const plain: SavedValue = fields["mons"];

    return Array.isArray(plain) ? portions.map(plain, toFields) : undefined;
  }

  const packed: Fields | undefined = toFields(fields["mz"]);
  const entries: SavedValue = packed?.["m"];
  const regions: SavedValue = packed?.["r"];

  if (format !== PACKED_FORMAT || !Array.isArray(entries) || !Array.isArray(regions)) {
    return undefined;
  }

  return portions.map(entries, (entry: JsonValue) => unpackFields(entry, regions));
}

function unpackFields(entry: JsonValue, regions: readonly JsonValue[]): Fields | undefined {
  if (!Array.isArray(entry)) {
    return undefined;
  }

  const region: number | undefined = toNumber(entry[PACKED_REGION]);

  return {
    ...toFields(entry[PACKED_REST]),
    uid: entry[PACKED_UID],
    id: entry[PACKED_ID],
    level: entry[PACKED_LEVEL],
    xp: entry[PACKED_XP],
    reg: region === undefined ? undefined : regions[region],
  };
}

/** The Pokédex of the save notes for every species whether the player ever had a shiny one. */
function readCaughtShinyIds(pokedex: Fields): number[] {
  return Object.entries(pokedex)
    .filter(([, entry]: [string, SavedValue]) =>
      Boolean(Array.isArray(entry) ? entry[PACKED_DEX_SHINY] : toFields(entry)?.["shiny"]),
    )
    .map(([id]: [string, SavedValue]) => Number(id));
}

function readUidsInCandyFactory(candy: SavedValue): Set<string> {
  const team: readonly JsonValue[] = toList(toFields(toFields(candy)?.["run"])?.["mons"]);

  return new Set(toTexts(team.map((entry: JsonValue) => toFields(entry)?.["src"] ?? null)));
}
