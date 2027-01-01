import type { Fields } from "./model/types/fields";
import type { SavedValue } from "./model/types/savedValue";
import { toFields, toTexts } from "./savedValues";

/**
 * Where the save notes a fight that has a team of its own: `event` for events and raids,
 * `zone` for legendary zones, Mega Raids and the weekly boss, `league` for the league.
 */
const FIGHTS_WITH_OWN_TEAM: readonly string[] = ["event", "zone", "league"];

/**
 * Who fights right now in a fight that is not the normal adventure. The game puts the team of every fight into `road` when it starts, in the same
 * moment in which it notes the fight, and the normal team when it ends. So `road` alone says nothing. When it is missing or empty,
 * nobody is known to fight, and the game fills it with its next step.
 */
export function readUidsInFight(fields: Fields): Set<string> {
  const adventure: Fields = toFields(fields["adv"]) ?? {};
  const fightsWithOwnTeam: boolean = FIGHTS_WITH_OWN_TEAM.some(
    (fight: string) => toFields(adventure[fight]) !== undefined,
  );

  return new Set(fightsWithOwnTeam && !isInTower(adventure) ? toTexts(fields["road"]) : []);
}

/** The Duel Tower or the Candy Factory. Copies of the player's Pokémon fight there, while `road` still holds an earlier team. */
function isInTower(adventure: Fields): boolean {
  const tower: SavedValue = adventure["tower"];

  return tower !== undefined && tower !== null;
}
