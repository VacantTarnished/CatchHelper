import { logOnce } from "../../logging/logOnce";
import { FIRST_FLOOR, RULES } from "../data/gameData";
import type { ShinyBonuses } from "../stats/model/types/shinyBonuses";
import type { Expedition } from "./model/interfaces/expedition";
import type { OwnedPokemon } from "./model/interfaces/ownedPokemon";
import type { SentTeam } from "./model/interfaces/sentTeam";
import type { Fields } from "./model/types/fields";
import type { JsonValue } from "./model/types/jsonValue";
import type { SavedValue } from "./model/types/savedValue";
import { toOwnedPokemon } from "./pokemon";
import { toFields, toList, toOptionalText, toTexts, toWholeNumber } from "./savedValues";

/**
 * Reads the expeditions that weren't collected yet.
 * They look the same in both forms of the save, because the game never packs the Pokémon in them.
 *
 * Nothing but the fields named here is ever read. Showing anything before the game does would be cheating.
 */
export function readExpeditions(slots: readonly JsonValue[], bonuses: ShinyBonuses): Expedition[] {
  return slots.map((slot: JsonValue) => {
    const fields: Fields = toFields(slot) ?? {};
    const saved: (Fields | undefined)[] = toList(fields["mons"]).map(toFields);
    const members: OwnedPokemon[] = readMembers(saved, bonuses);

    return {
      slot: toWholeNumber(fields["bay"]),
      uids: toTexts(fields["team"]),
      members,
      sentTeam: saved.some(isLent) ? undefined : toSentTeam(fields, members, saved.length),
    };
  });
}

function readMembers(saved: readonly (Fields | undefined)[], bonuses: ShinyBonuses): OwnedPokemon[] {
  return saved
    .filter((member: Fields | undefined) => !isLent(member))
    .map((member: Fields | undefined) => toOwnedPokemon(member, bonuses))
    .filter((member: OwnedPokemon | undefined) => member !== undefined);
}

function toSentTeam(fields: Fields, team: readonly OwnedPokemon[], savedCount: number): SentTeam | undefined {
  const theme: string | undefined = toOptionalText(fields["theme"]);
  const startFloor: number | undefined = readStartFloor(fields["from"]);
  const complete: boolean = savedCount === RULES.teamSize && team.length === RULES.teamSize;

  if (!complete || theme === undefined || startFloor === undefined) {
    logOnce("An expedition in the save is not understood, so there is no team for its slot.");

    return undefined;
  }

  return { theme, team, startFloor, startedAt: toWholeNumber(fields["start"]) };
}

/** Such a Pokémon belongs to a friend of the player, and no other player's Pokémon are any of our business. */
function isLent(member: Fields | undefined): boolean {
  return Boolean(member?.["lent"]);
}

/** Like the game, takes an expedition without a floor for one from the first. */
function readStartFloor(from: SavedValue): number | undefined {
  const floor: number | undefined = toWholeNumber(from ?? FIRST_FLOOR);

  return floor === undefined || floor > RULES.lastFloor ? undefined : Math.max(FIRST_FLOOR, floor);
}
