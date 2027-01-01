import { rateAtFirstSight } from "../../fights/duel";
import { createCompanion } from "../../fights/fighters";
import type { Fighter } from "../../fights/model/interfaces/fighter";
import type { FightKind } from "../../fights/model/interfaces/fightKind";
import type { ShinyRaidHelpers } from "../../game/data/bosses/model/interfaces/shinyRaidHelpers";
import { SHINY_RAID_RULES } from "../../game/data/bosses/shinyRaids";
import { SPECIES } from "../../game/data/gameData";
import type { Species } from "../../game/data/model/interfaces/species";
import { NOTHING_SWITCHED_OFF } from "../../game/moves/movesInUse";
import { NO_TASTE } from "../../game/stats/battleStats";
import { getEntryAt } from "../../lists/entryAt";
import { sortByRating } from "../../lists/ratedOrder";
import type { Portions } from "../../pacing/portions";

/** Where it begins in a list of which 1 is the end. */
const WEAKER_HALF: number = 0.5;

/**
 * Made-up helpers for this raid, always the same ones. Who really helps is drawn by the game or lent by friends, and neither is ever read.
 *
 * They come from the weaker half of all that the game chooses from. Better ones come a bit more often, but with those nearly every
 * team wins. Which of the player's own do best shows only when they are needed.
 */
export async function chooseHelpers(
  boss: Fighter,
  kind: FightKind,
  pokemonIds: readonly number[],
  portions: Portions,
): Promise<Fighter[]> {
  const candidates: Species[] = pokemonIds
    .map((id: number) => SPECIES.get(id))
    .filter((species: Species | undefined) => species !== undefined);
  const rated: [Fighter, number][] = await portions.map(candidates, (species: Species): [Fighter, number] => {
    const helper: Fighter = createHelper(species, kind);

    return [helper, rateAtFirstSight(helper, boss, kind)];
  });
  const bestFirst: Fighter[] = sortByRating(rated);

  return listPlaces(bestFirst.length).map((place: number) => getEntryAt(bestFirst, place));
}

function createHelper(species: Species, kind: FightKind): Fighter {
  const { level, rank }: ShinyRaidHelpers = SHINY_RAID_RULES.helpers;

  return createCompanion(
    { species, level, rank, shiny: false, shinyBonus: 0, taste: NO_TASTE, switchedOffMoves: NOTHING_SWITCHED_OFF },
    kind,
  );
}

/** Where the helpers stand among so many, of whom the best is the first: in the middle of equal parts of the weaker half. */
function listPlaces(candidateCount: number): number[] {
  const { count }: ShinyRaidHelpers = SHINY_RAID_RULES.helpers;

  return Array.from({ length: candidateCount === 0 ? 0 : count }, (_: unknown, part: number) =>
    Math.floor((WEAKER_HALF + (1 - WEAKER_HALF) * ((part + 0.5) / count)) * candidateCount),
  );
}
