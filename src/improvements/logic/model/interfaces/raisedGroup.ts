import type { NewcomerGroup } from "../../../../teams/model/interfaces/newcomerGroup";

/** The player's Pokémon as strong as they can get without a rank above this one. */
export interface RaisedGroup {
  newcomers: NewcomerGroup;
  highestRank: number;
}
