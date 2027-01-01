import type { NewcomerTeam } from "../../../../teams/model/interfaces/newcomerTeam";
import type { Gain } from "./gain";

/** One of the player's Pokémon as strong as it can get, and how much better the team around it does. */
export interface MeasuredNewcomer extends NewcomerTeam {
  gain: Gain;
}
