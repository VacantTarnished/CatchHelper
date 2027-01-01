import { BOSS_WEEK } from "./bossWeek.ts";
import { createEarlierExpedition } from "./expeditions.ts";
import type { PlainSave } from "./model/interfaces/plainSave.ts";
import type { SavedAdventure } from "./model/interfaces/savedAdventure.ts";
import type { SavedDexEntry } from "./model/interfaces/savedDexEntry.ts";
import type { SavedAttackDay } from "./model/interfaces/savedAttackDay.ts";
import type { SavedExpedition } from "./model/interfaces/savedExpedition.ts";
import type { SavedPokemon } from "./model/interfaces/savedPokemon.ts";
import type { SavedWorldBoss } from "./model/interfaces/savedWorldBoss.ts";
import type { PackedDexEntry } from "./model/types/packedDexEntry.ts";
import type { PackedPokemon } from "./model/types/packedPokemon.ts";
import { SaveKind } from "./model/enums/saveKind.ts";
import { POKEMON_TO_LEVEL, RANKED_TWINS } from "./pokemonToLevel.ts";
import { SWITCHED_IDS } from "./switchedIds.ts";

/** The saves that the test page offers. All of them are invented; none holds anything of a real player. */
export const SAVE_KINDS: Readonly<Record<SaveKind, string>> = {
  [SaveKind.Many]: "3000 Pokémon",
  [SaveKind.Packed]: "3000 Pokémon, packed save",
  [SaveKind.Fast]: "3000 Pokémon, and the game at its highest speed",
  [SaveKind.Usual]: "900 Pokémon",
  [SaveKind.Veteran]: "Every Pokémon at the highest level and rank, good enough for tier V of the weekly raid",
  [SaveKind.Few]: "Five Pokémon",
  [SaveKind.Weak]: "Weak Pokémon that fall on the first floors",
  [SaveKind.LongNames]: "Those with the longest names",
  [SaveKind.LongShinyNames]: "Three shinies with the longest names",
  [SaveKind.Megas]: "Many megas, of which a team holds one",
  [SaveKind.Twins]: "Pokémon with a shiny twin",
  [SaveKind.Copies]: "Equal copies, and one with another taste",
  [SaveKind.Legendaries]: "Legendaries that are kept apart",
  [SaveKind.SwitchedOff]: "Metagross with only Tackle switched on",
  [SaveKind.Switches]: "Two with attacks switched off, and one who should switch some off against Hoopa",
  [SaveKind.One]: "One Pokémon",
  [SaveKind.None]: "No Pokémon",
  [SaveKind.UsedToday]: "All used today",
  [SaveKind.UsedYesterday]: "All used yesterday",
  [SaveKind.AllSent]: "No expedition left today",
  [SaveKind.Underway]: "A running, a finished and a recalled expedition",
  [SaveKind.Lent]: "An expedition with a friend's Pokémon",
  [SaveKind.OddExpedition]: "An expedition that isn't understood",
  [SaveKind.Fighting]: "Metagross and two others are in a raid",
  [SaveKind.Away]: "The five best are in the Underground, the day care and a trade",
  [SaveKind.Resting]: "Three have attacked each shield of the world boss today",
  [SaveKind.FoughtArceus]: "900 Pokémon, after a fight against the Elite of the world boss, so its strength is known",
  [SaveKind.ToLevel]: "Pokémon to level, and some candies",
  [SaveKind.ToLevelWithoutCandy]: "Pokémon to level, without a candy",
  [SaveKind.ToLevelEarly]: "Pokémon to level, before the eighth badge",
  [SaveKind.ToLevelLinked]: "Pokémon to level, in the second of two linked regions",
  [SaveKind.ToLevelRankedTwin]: "Two Pikachu at level 100, one of them with a rank",
  [SaveKind.NewTheme]: "A new theme in the first slot",
  [SaveKind.NewThemes]: "New themes in all slots",
  [SaveKind.NoTheme]: "No theme in the first slot",
  [SaveKind.Broken]: "Broken save",
  [SaveKind.Missing]: "No save",
};

export const SAVE_KEY: string = "gachamon-save-v1";
/** In this order the slots offer them at first. */
export const THEMES: readonly string[] = [
  "crystal",
  "galleries",
  "dark",
  "flooded",
  "volcanic",
  "ancient",
  "lush",
  "frozen",
];
/** The two speeds of the game that a player can choose. */
const USUAL_SPEED: number = 1;
const HIGHEST_SPEED: number = 4;
export const MOST_SLOTS: number = 4;
export const TEAM_SIZE: number = 3;
const ADVENTURE_TEAM_SIZE: number = 6;
const RAID_TEAM_SIZE: number = 3;
/** The slots with an expedition in the saves that are about those, whatever else is chosen. */
const SLOTS_UNDERWAY: Partial<Record<SaveKind, readonly number[]>> = {
  [SaveKind.Underway]: [0, 1, 2],
  [SaveKind.Lent]: [0],
  [SaveKind.OddExpedition]: [0],
  [SaveKind.Away]: [0],
};
/** For each slot that is bought there are more expeditions, but not for the last one. */
const EXPEDITIONS_PER_DAY: Readonly<Record<number, number>> = { 1: 8, 2: 9, 3: 10, 4: 10 };
const UNKNOWN_THEME: string = "brand-new";

const MANY: number = 3000;
/** About as many as somebody has who has played for some months. */
const USUAL: number = 900;
const FEW: number = 5;
/** As many as there are species, so that a veteran has one of each. */
const VETERAN: number = 721;
const HIGHEST_RANK: number = 5;
const WEAK: number = 30;
const HIGHEST_WEAK_LEVEL: number = 12;
/** High enough for every floor that a run can start on. */
export const HIGH_RECORD: number = 160;
const DAY_MILLISECONDS: number = 24 * 60 * 60 * 1000;
const MINUTE_MILLISECONDS: number = 60 * 1000;
const FIRST_CATCH: number = Date.UTC(2026, 0, 1);
const LAST_POKEDEX_ID: number = 721;
const FORM_IDS: readonly number[] = [38601, 49301, 64602, 47901, 70031, 20101];
/** The Pokémon of the saves that consist of certain ones. All are strong, so that nothing else decides. */
const CHOSEN_IDS: Partial<Record<SaveKind, readonly number[]>> = {
  // In one language or the other.
  [SaveKind.LongNames]: [66612, 66606, 66601, 71003, 67607, 66602, 55001, 35102, 64903, 38602, 67102, 64101],
  // All are shiny, which makes a name wider still. Only three, so that each of them is named.
  [SaveKind.LongShinyNames]: [71003, 71103, 66612],
  [SaveKind.Megas]: [
    ...[70031, 70061, 70091, 70151, 70941, 71301, 71501, 72481],
    ...[143, 445, 373, 376, 248, 149, 230, 635],
  ],
  // Every second one is shiny.
  [SaveKind.Twins]: [445, 445, 143, 143, 373, 373, 445, 445],
  // Every seventh one has a taste, so the first two Garchomp are equal and the last one is not.
  [SaveKind.Copies]: [376, 445, 445, 143, 143, 373, 373, 445, 248, 149],
  // Reshiram, Zekrom, Kyurem and its two other forms.
  [SaveKind.Legendaries]: [643, 644, 646, 64601, 64602, 445, 143, 25, 129],
  [SaveKind.SwitchedOff]: [376, 445, 143, 373, 248, 149, 230, 635],
  // Against Hoopa as an Elite, Vivillon is best with two moves, and Gourgeist and Tyranitar with all.
  [SaveKind.Switches]: SWITCHED_IDS,
  // The first three are in the raid.
  [SaveKind.Fighting]: [376, 445, 143, 373, 248, 149, 230, 635],
  // The first three are in the Underground, the next in the day care, and the one after that is offered for a trade.
  [SaveKind.Away]: [376, 445, 248, 149, 635, 143, 230, 373, 130, 94, 65, 131],
  // The first three rest from the first shield until the next day of the event, and the next three from the second.
  [SaveKind.Resting]: [409, 376, 445, 248, 149, 635, 143, 230, 373, 94],
};
/** Those with a list of their own for the card of a Pokémon. Without a save that can be read the page still has some whose card opens. */
const TO_LEVEL: Partial<Record<SaveKind, readonly Partial<SavedPokemon>[]>> = {
  [SaveKind.ToLevel]: POKEMON_TO_LEVEL,
  [SaveKind.ToLevelWithoutCandy]: POKEMON_TO_LEVEL,
  [SaveKind.ToLevelEarly]: POKEMON_TO_LEVEL,
  [SaveKind.ToLevelLinked]: POKEMON_TO_LEVEL,
  [SaveKind.ToLevelRankedTwin]: RANKED_TWINS,
  [SaveKind.Broken]: POKEMON_TO_LEVEL,
  [SaveKind.Missing]: POKEMON_TO_LEVEL,
};
/** The English names of those who can't be sent in the save `Away`: the three in the Underground, and the two in the day care and in the trade. */
export const NAMES_OF_AWAY: readonly string[] = ["Metagross", "Garchomp", "Tyranitar", "Dragonite", "Hydreigon"];
/** What is switched off, by the id of the Pokémon. */
const SWITCHED_OFF_MOVES: Partial<Record<SaveKind, Readonly<Record<number, readonly string[]>>>> = {
  // All attacks of Metagross but Tackle. With them it is the best one for the theme of the first slot.
  [SaveKind.SwitchedOff]: {
    376: [
      ...["zen-headbutt", "gyro-ball", "flash-cannon", "confusion", "metal-claw", "pursuit", "take-down", "iron-head"],
      ...["psychic", "psychic-fangs", "meteor-mash", "hammer-arm", "hyper-beam", "future-sight"],
    ],
  },
  [SaveKind.Switches]: { 71103: ["phantom-force", "shadow-ball", "power-whip"], 248: ["foul-play"] },
};
/** One in the day care and one in a trade. */
const ELSEWHERE: number = 2;
const RESTING: number = 3;
/** The last chapter of the first region, and what its champion gives. */
const LAST_CHAPTER: number = 13;
const CHAMPION_BADGE: string = "Maître";
const EIGHTH_CHAPTER: number = 7;
/** Up to its gym no Pokémon of that region gets above level 46. */
const FIFTH_CHAPTER_OF_JOHTO: number = 18;
const JOHTO: string = "johto";
const CANDIES: Readonly<Record<string, number>> = {
  "exp-candy-s": 40,
  "exp-candy-m": 12,
  "exp-candy-xl": 3,
  "exp-candy-big": 80,
  "rare-candy": 12,
};
const RAID: object = { raid: true, reg: "kanto", id: 150 };
const UID_TIME_LENGTH: number = 8;

export function getExpeditionsPerDay(slotCount: number): number {
  return EXPEDITIONS_PER_DAY[slotCount] ?? 0;
}

/** The text that the game would have in its storage, or nothing for a player without a save. */
export function createSaveText(
  kind: SaveKind,
  slotCount: number,
  now: Date,
  busySlots: number[] = [],
  record: number = HIGH_RECORD,
  expeditionsLeft: number = getExpeditionsPerDay(slotCount),
): string | null {
  if (kind === SaveKind.Missing) {
    return null;
  }

  if (kind === SaveKind.Broken) {
    return '{"mons":[{"uid":';
  }

  const save: PlainSave = createPlainSave(kind, slotCount, now, busySlots, record, expeditionsLeft);

  return kind === SaveKind.Packed ? packText(save) : JSON.stringify(save);
}

/**
 * In the busy slots is an expedition that wasn't collected yet, each with three of the player's Pokémon. Those count as sent today, so
 * there can be fewer expeditions left than asked for.
 */
export function createPlainSave(
  kind: SaveKind,
  slotCount: number,
  now: Date,
  busySlots: number[] = [],
  record: number = HIGH_RECORD,
  expeditionsLeft: number = getExpeditionsPerDay(slotCount),
): PlainSave {
  const all: SavedPokemon[] = createPokemonOf(kind);
  const taken: number[] = (SLOTS_UNDERWAY[kind] ?? busySlots).filter((slot: number) => slot < slotCount);
  const [inDayCare, offered]: SavedPokemon[] = kind === SaveKind.Away ? all.slice(taken.length * TEAM_SIZE) : [];
  const mons: SavedPokemon[] = getPokemonAtHand(kind, all, taken.length * TEAM_SIZE);
  const slots: SavedExpedition[] = taken.map((slot: number, index: number) =>
    createEarlierExpedition(
      kind,
      slot,
      THEMES[slot] ?? "",
      all.slice(index * TEAM_SIZE, (index + 1) * TEAM_SIZE),
      now.getTime(),
    ),
  );
  const perDay: number = getExpeditionsPerDay(slotCount);
  const lastDay: Date = kind === SaveKind.UsedYesterday ? new Date(now.getTime() - DAY_MILLISECONDS) : now;
  const usedPokemon: SavedPokemon[] =
    kind === SaveKind.UsedToday || kind === SaveKind.UsedYesterday
      ? all
      : slots.flatMap((slot: SavedExpedition) => slot.mons);

  return {
    mons,
    dex: Object.fromEntries(all.map(({ id, shiny }: SavedPokemon) => [id, { caught: 1, ...(shiny && { shiny: 1 }) }])),
    under: {
      day: getParisDay(lastDay),
      sent: kind === SaveKind.AllSent ? perDay : Math.max(slots.length, perDay - expeditionsLeft),
      extra: slotCount - 1,
      top: record,
      best: record,
      used: Object.fromEntries(usedPokemon.map(({ uid }: SavedPokemon) => [uid, 1])),
      next: { ...getOfferedThemes(kind, slotCount), ...getThemesAfter(taken) },
      slots,
    },
    adv: createAdventure(kind),
    road: mons
      .slice(0, kind === SaveKind.Fighting ? RAID_TEAM_SIZE : ADVENTURE_TEAM_SIZE)
      .map(({ uid }: SavedPokemon) => uid),
    eventTeams: {},
    items: kind === SaveKind.ToLevelWithoutCandy ? {} : { ...CANDIES },
    ...(kind === SaveKind.ToLevelLinked && {
      travel: { to: [JOHTO] },
      link: { from: "kanto", to: JOHTO, side: "to" as const },
    }),
    ...(kind === SaveKind.Resting && { wb: createWorldBoss(mons) }),
    ...(kind === SaveKind.FoughtArceus && { wb: { ...createAttackDay([]), fight: BOSS_WEEK } }),
    ...(inDayCare && { pension: { mons: [{ mon: inDayCare }] } }),
    ...(offered && { tradeOut: { mon: offered } }),
  };
}

function createAdventure(kind: SaveKind): SavedAdventure {
  const event: object | null = kind === SaveKind.Fighting ? RAID : null;
  const speed: number = kind === SaveKind.Fast ? HIGHEST_SPEED : USUAL_SPEED;

  return { event, zone: null, league: null, tower: null, speed, ...createProgress(kind) };
}

function createProgress(kind: SaveKind): Pick<SavedAdventure, "unlocked" | "badges"> {
  switch (kind) {
    case SaveKind.ToLevelEarly:
      return { unlocked: EIGHTH_CHAPTER, badges: [] };
    case SaveKind.ToLevelLinked:
      return { unlocked: FIFTH_CHAPTER_OF_JOHTO, badges: [CHAMPION_BADGE] };
    default:
      return { unlocked: LAST_CHAPTER, badges: [CHAMPION_BADGE] };
  }
}

/** The second day of the eighth week, after one attack on the shield. */
function createWorldBoss(mons: readonly SavedPokemon[]): SavedWorldBoss {
  return { ...createAttackDay(mons.slice(0, RESTING)), s2: createAttackDay(mons.slice(RESTING, 2 * RESTING)) };
}

function createAttackDay(attackers: readonly SavedPokemon[]): SavedAttackDay {
  return { ed: 8, day: 1, n: 1, used: Object.fromEntries(attackers.map(({ uid }: SavedPokemon) => [uid, 1])) };
}

/** Without those who are away. A save can have the ones in the Underground in both places, which one of ours does. */
function getPokemonAtHand(kind: SaveKind, all: readonly SavedPokemon[], inUnderground: number): SavedPokemon[] {
  if (kind === SaveKind.Away) {
    return [...all.slice(0, inUnderground), ...all.slice(inUnderground + ELSEWHERE)];
  }

  return all.slice(inUnderground);
}

function getOfferedThemes(kind: SaveKind, slotCount: number): Record<string, string> {
  const themes: string[] = THEMES.slice(0, slotCount).map((theme: string) =>
    kind === SaveKind.NewThemes ? UNKNOWN_THEME : theme,
  );
  const { 0: first, ...others }: Record<string, string> = Object.fromEntries(themes.entries());

  switch (kind) {
    case SaveKind.NewTheme:
      return { 0: UNKNOWN_THEME, ...others };
    case SaveKind.NoTheme:
      return others;
    default:
      return { 0: first ?? "", ...others };
  }
}

/** What the slots offer once their expedition is collected. The game draws that when it starts. */
function getThemesAfter(taken: readonly number[]): Record<string, string> {
  return Object.fromEntries(taken.map((slot: number) => [slot, THEMES[slot + MOST_SLOTS] ?? ""]));
}

function createPokemonOf(kind: SaveKind): SavedPokemon[] {
  const ids: readonly number[] | undefined = CHOSEN_IDS[kind];
  const toLevel: readonly Partial<SavedPokemon>[] | undefined = TO_LEVEL[kind];

  if (kind === SaveKind.Weak) {
    return Array.from({ length: WEAK }, (_: unknown, index: number) => ({
      ...makeUpPokemon(index),
      level: 1 + (index % HIGHEST_WEAK_LEVEL),
      rank: 0,
    }));
  }

  if (toLevel !== undefined) {
    return toLevel.map((pokemon: Partial<SavedPokemon>, index: number) => ({
      ...makeUpPokemon(index),
      rank: 0,
      taste: undefined,
      shiny: false,
      ...pokemon,
    }));
  }

  if (kind === SaveKind.Veteran) {
    return Array.from({ length: VETERAN }, (_: unknown, index: number) => ({
      ...makeUpPokemon(index),
      level: 100,
      rank: HIGHEST_RANK,
    }));
  }

  if (ids === undefined) {
    return Array.from({ length: getPokemonCount(kind) }, (_: unknown, index: number) => makeUpPokemon(index));
  }

  return ids.map((id: number, index: number) => ({
    ...makeUpPokemon(index),
    id,
    level: 100,
    rank: 4,
    shiny: kind === SaveKind.LongShinyNames || (kind === SaveKind.Twins && isEvery(2, index + 1)),
    ban: getSwitchedOffMoves(kind, id),
  }));
}

/** Missing for a Pokémon with all its moves on, as in the game's own save. */
function getSwitchedOffMoves(kind: SaveKind, id: number): string[] | undefined {
  const moves: readonly string[] | undefined = SWITCHED_OFF_MOVES[kind]?.[id];

  return moves && [...moves];
}

function getPokemonCount(kind: SaveKind): number {
  switch (kind) {
    case SaveKind.None:
      return 0;
    case SaveKind.One:
      return 1;
    case SaveKind.Usual:
    case SaveKind.FoughtArceus:
      return USUAL;
    case SaveKind.Few:
      return FEW;
    default:
      return MANY;
  }
}

/** Spreads species, levels and ranks so that a collection has some of everything, and is the same every time. */
function makeUpPokemon(index: number): SavedPokemon {
  const caughtAt: number = FIRST_CATCH + index * MINUTE_MILLISECONDS;
  const ranked: boolean = isEvery(4, index);
  const tasteful: boolean = isEvery(7, index);

  return {
    uid: caughtAt.toString(36).padStart(UID_TIME_LENGTH, "0") + index.toString(36),
    id: FORM_IDS[index % 100] ?? 1 + ((index * 97) % LAST_POKEDEX_ID),
    level: isEvery(3, index) ? 100 : 1 + ((index * 41) % 100),
    xp: 0,
    shiny: isEvery(50, index),
    reg: "kanto",
    where: "Route 1",
    caughtAt,
    ...(ranked && { rank: 1 + (index % 5) }),
    ...(tasteful && { taste: { h: "atk", up: { spa: 12.5 } } }),
  };
}

/** Whether something comes at this place that comes again and again after so many places. */
function isEvery(count: number, index: number): boolean {
  return index % count === 0;
}

/** The day in Paris, written like 2026-12-27, which is how dates look in Swedish. */
export function getParisDay(time: Date): string {
  return time.toLocaleDateString("sv-SE", { timeZone: "Europe/Paris" });
}

/** The form in which the game writes a save that would not fit into the browser's storage otherwise. */
export function packText({ mons, dex, ...rest }: PlainSave): string {
  const regions: string[] = [...new Set(mons.map(({ reg }: SavedPokemon) => reg))];
  const places: string[] = [...new Set(mons.map(({ where }: SavedPokemon) => where))];
  const packedPokemon: PackedPokemon[] = mons.map(
    ({ uid, id, level, xp, reg, where, caughtAt, shiny, ...others }: SavedPokemon) => [
      uid,
      id,
      level,
      xp,
      regions.indexOf(reg),
      places.indexOf(where),
      caughtAt - parseInt(uid.slice(0, UID_TIME_LENGTH), 36),
      // Not being shiny is the usual case, which the game leaves out.
      { ...(shiny && { shiny }), ...others },
    ],
  );
  const packedDex: PackedDexEntry[] = Object.entries(dex).map(([id, { caught, shiny }]: [string, SavedDexEntry]) => [
    id,
    shiny === undefined ? [caught] : [caught, null, null, shiny],
  ]);

  return JSON.stringify({
    ...rest,
    dex: Object.fromEntries(packedDex),
    fmt: 2,
    mz: { m: packedPokemon, r: regions, w: places, dx: 1 },
  });
}
