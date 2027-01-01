import type { OwnedPokemon } from "../../../../../game/save/model/interfaces/ownedPokemon";
import type { FreeSlot } from "../../../teams/model/interfaces/freeSlot";
import type { TeamAway } from "./teamAway";

/** Everything that the shown teams and their floors depend on. */
export interface Situation {
  pokemon: readonly OwnedPokemon[];
  slots: readonly FreeSlot[];
  expeditionsLeft: number;
  startFloors: readonly number[];
  teamsAway: readonly TeamAway[];
  /** How many percent of the average loot a later start may cost, as the player has chosen it. */
  highestLootLossPercent: number;
}
