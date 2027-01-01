import { LinkSide } from "./model/enums/linkSide";
import type { Journey } from "./model/interfaces/journey";
import type { RegionLink } from "./model/interfaces/regionLink";
import type { Fields } from "./model/types/fields";
import type { SavedValue } from "./model/types/savedValue";
import { toFields, toOptionalText, toTexts, toWholeNumber } from "./savedValues";

/** Nothing when a part of it isn't understood, because every number that follows from it could be wrong then. */
export function readJourney(fields: Fields): Journey | undefined {
  const adventure: Fields | undefined = toFields(fields["adv"]);
  // The game takes a missing one for the first chapter.
  const chapter: number | undefined = toWholeNumber(adventure?.["unlocked"] ?? 0);
  const link: RegionLink | undefined = readLink(fields);

  if (adventure === undefined || chapter === undefined || (hasLink(fields) && link === undefined)) {
    return undefined;
  }

  return {
    chapter,
    badges: new Set(toTexts(adventure["badges"])),
    openRegions: new Set(toTexts(toFields(fields["travel"])?.["to"])),
    link,
  };
}

function hasLink({ link }: Fields): boolean {
  return link !== undefined && link !== null;
}

/** Nothing unless all of it is understood. */
function readLink(fields: Fields): RegionLink | undefined {
  const link: Fields | undefined = toFields(fields["link"]);
  const from: string | undefined = toOptionalText(link?.["from"]);
  const to: string | undefined = readLinkedRegion(fields);
  const side: SavedValue = link?.["side"];

  return from === undefined || to === undefined || !isSide(side) ? undefined : { from, to, side };
}

/**
 * The new one of two linked regions, also when the rest of the link isn't understood: who may fight where depends on this alone, and without it
 * we would recommend Pokémon that can't go.
 */
export function readLinkedRegion(fields: Fields): string | undefined {
  return toOptionalText(toFields(fields["link"])?.["to"]);
}

function isSide(side: SavedValue): side is LinkSide {
  return Object.values<SavedValue>(LinkSide).includes(side);
}
