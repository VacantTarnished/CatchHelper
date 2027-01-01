import type { Theme } from "../../../../../game/data/model/interfaces/theme";
import type { SentTeam } from "../../../../../game/save/model/interfaces/sentTeam";

/** A team that the player has sent, in the slot in which the game shows it until the expedition is collected. */
export interface TeamAway extends Omit<SentTeam, "theme"> {
  slot: number;
  theme: Theme;
}
